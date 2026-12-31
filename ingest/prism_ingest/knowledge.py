"""Ebene 2: Fachquellen zu erkannten Themen vorschlagen (Bundestag-DIP, OpenAlex).

Ohne Sprachmodell: Gesucht wird mit den Begriffen der Themenbezeichnung.
- Bundestag-DIP (deutsch): Vorgänge der letzten drei Jahre, deren Titel einen Begriff enthält.
- OpenAlex (überwiegend englisch): Die Begriffe werden über Wikidata übertragen, aber nur,
  wenn Wikidata genau diesen deutschen Begriff kennt. Sonst wird der deutsche Begriff verwendet.

Die Vorschläge sind ungeprüft. Ob eine Quelle passt, entscheidet die Redaktion.
Ergebnisse werden zwischengespeichert, damit nicht jeder Abruf alle Dienste erneut fragt.
"""

from __future__ import annotations

import json
import logging
import os
import re
import time
import urllib.error
import urllib.request
from datetime import timedelta
from urllib.parse import urlencode

from .config import Settings
from .store import Store, now

log = logging.getLogger("prism_ingest")

# Öffentlicher Schlüssel aus der DIP-Dokumentation (openapi.yaml). Für den Dauerbetrieb einen
# eigenen Schlüssel bei parlamentsdokumentation@bundestag.de beantragen: PRISM_DIP_API_KEY.
DIP_PUBLIC_KEY = "R2BZaee.DjdCyihKZMf8AOjtScubP2EVydegzjmBIQ"

TTL = {"wikidata": timedelta(days=30), "openalex": timedelta(hours=24), "dip": timedelta(hours=12),
       # Ebene 3: Volltexte und Kurzfassungen ändern sich nicht, Vorgänge bekommen neue Drucksachen
       "dip-vorgang": timedelta(days=2), "dip-text": timedelta(days=30), "openalex-work": timedelta(days=30)}
MAX_TOPICS = 40  # nur die Themen mit der höchsten Medienabdeckung
MIN_CORE_OUTLETS = 3
MAX_NEW_LOOKUPS = 90  # Obergrenze neuer Anfragen je Lauf; der Rest folgt im nächsten
PER_PROVIDER = 3
REQUEST_GAP = 0.4  # Sekunden zwischen zwei Anfragen
OPENALEX_TYPES = "article|review|book-chapter|report"


class Knowledge:
    def __init__(self, store: Store, settings: Settings):
        self.store = store
        self.user_agent = settings.user_agent
        self.dip_key = os.environ.get("PRISM_DIP_API_KEY") or DIP_PUBLIC_KEY
        contact = os.environ.get("PRISM_BOT_CONTACT", "")
        self.mailto = contact.removeprefix("mailto:") if "@" in contact else None
        self.budget = MAX_NEW_LOOKUPS
        self._last = 0.0

    # ---------- HTTP mit Zwischenspeicher ----------

    def _get_json(self, url: str, headers: dict | None = None) -> dict | None:
        wait = self._last + REQUEST_GAP - time.monotonic()
        if wait > 0:
            time.sleep(wait)
        self._last = time.monotonic()
        req = urllib.request.Request(url, headers={"User-Agent": self.user_agent, "Accept": "application/json", **(headers or {})})
        try:
            with urllib.request.urlopen(req, timeout=20) as r:
                return json.loads(r.read(5 * 1024 * 1024))
        except (urllib.error.URLError, TimeoutError, OSError, ValueError) as e:
            log.warning("Fachquellen: %s nicht erreichbar: %s", url.split("?")[0], e)
            return None

    def _cached(self, kind: str, key: str, fetch):
        """Liefert (Ergebnis, aus_cache). Fehlgeschlagene Anfragen werden nicht gespeichert."""
        row = self.store.lookup(f"{kind}:{key}")
        if row and now() - row[0] < TTL[kind]:
            return json.loads(row[1])
        if self.budget <= 0:
            return None
        self.budget -= 1
        result = fetch()
        if result is not None:
            self.store.save_lookup(f"{kind}:{key}", json.dumps(result, ensure_ascii=False))
        return result

    # ---------- Wikidata ----------

    def english(self, term: str) -> str | None:
        def fetch():
            q = urlencode({"action": "wbsearchentities", "search": term, "language": "de", "uselang": "en",
                           "limit": 1, "format": "json"})
            data = self._get_json(f"https://www.wikidata.org/w/api.php?{q}")
            if data is None:
                return None
            hits = data.get("search", [])
            if not hits:
                return {"en": None}
            hit = hits[0]
            match = hit.get("match", {})
            exact = match.get("language") == "de" and match.get("text", "").lower() == term.lower()
            label = hit.get("label")
            # Nur übernehmen, wenn Wikidata genau diesen Begriff kennt und ein englisches Label hat
            return {"en": label if exact and label and label.lower() != term.lower() else None}

        result = self._cached("wikidata", term.lower(), fetch)
        return result.get("en") if result else None

    # ---------- Bundestag-DIP ----------

    def dip(self, terms: list[str]) -> list[dict]:
        terms = terms[:2]
        key = "|".join(t.lower() for t in terms)

        def fetch():
            params = [("f.titel", t) for t in terms]
            params += [("f.datum.start", (now() - timedelta(days=3 * 365)).date().isoformat()), ("format", "json")]
            data = self._get_json(f"https://search.dip.bundestag.de/api/v1/vorgang?{urlencode(params)}",
                                  {"Authorization": f"ApiKey {self.dip_key}"})
            if data is None or "documents" not in data:
                return None
            return [
                {"id": d["id"], "title": d.get("titel", ""), "date": d.get("datum"), "kind": d.get("vorgangstyp", "")}
                for d in data["documents"][:25]
            ]

        docs = self._cached("dip", key, fetch) or []
        scored = []
        for d in docs:
            title = d["title"].lower()
            score = sum(1 for t in terms if t.lower() in title)
            if score:
                scored.append((score, d["date"] or "", d))
        scored.sort(key=lambda x: (x[0], x[1]), reverse=True)
        return [
            {"provider": "Bundestag-DIP", "title": d["title"], "url": f"https://dip.bundestag.de/vorgang/-/{d['id']}",
             "date": d["date"], "kind": d["kind"], "detail": "Deutscher Bundestag"}
            for _, _, d in scored[:PER_PROVIDER]
        ]

    # ---------- OpenAlex ----------

    def openalex(self, terms: list[str]) -> tuple[list[dict], str]:
        words = [self.english(t) or t for t in terms[:3]]
        query = " ".join(words)

        def fetch():
            params = {
                "search": query,
                "filter": f"from_publication_date:2015-01-01,type:{OPENALEX_TYPES}",
                "per-page": 10,
                "select": "id,display_name,publication_year,doi,type,primary_location",
            }
            if self.mailto:
                params["mailto"] = self.mailto  # „polite pool“ von OpenAlex
            data = self._get_json(f"https://api.openalex.org/works?{urlencode(params)}")
            if data is None or "results" not in data:
                return None
            return [
                {"id": w["id"], "title": w.get("display_name") or "", "year": w.get("publication_year"),
                 "doi": w.get("doi"), "type": w.get("type", ""),
                 "venue": ((w.get("primary_location") or {}).get("source") or {}).get("display_name")}
                for w in data["results"]
            ]

        works = self._cached("openalex", query.lower(), fetch) or []
        tokens = {w.lower() for word in words for w in re.findall(r"[^\W\d_]{4,}", word)}
        out = []
        for w in works:
            if not w["title"] or not any(tok in w["title"].lower() for tok in tokens):
                continue  # Titel ohne einen der Suchbegriffe ist meist kein Treffer
            out.append({"provider": "OpenAlex", "title": w["title"], "url": w["doi"] or w["id"],
                        "date": str(w["year"]) if w["year"] else None, "kind": w["type"], "detail": w["venue"]})
            if len(out) == PER_PROVIDER:
                break
        return out, query

    # ---------- je Thema ----------

    def suggest(self, terms: list[str]) -> dict:
        dip = self.dip(terms)
        works, query = self.openalex(terms)
        return {"sources": dip + works, "queries": {"Bundestag-DIP": " ODER ".join(terms[:2]), "OpenAlex": query}}


def enrich(topics: list[dict], store: Store, settings: Settings) -> None:
    """Ergänzt die Themen mit der höchsten Medienabdeckung um Vorschläge für Fachquellen."""
    k = Knowledge(store, settings)
    eligible = [t for t in topics if not t["offTopic"] and len(t["coverage"]["outletIds"]) >= MIN_CORE_OUTLETS]
    for t in eligible[:MAX_TOPICS]:
        terms = t["labelTerms"]  # dieselben Begriffe wie in der angezeigten Bezeichnung
        if terms:
            t["knowledge"] = k.suggest(terms)
