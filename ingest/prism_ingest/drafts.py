"""Ebene 3: Entwürfe für Wissenskarten aus Fachquellen, zur Prüfung durch die Redaktion.

Grundlage sind nur die Fachquellen aus Ebene 2, nie Texte der Medien:
- Bundestag-DIP: Volltexte der Drucksachen zu den gefundenen Vorgängen. Sie sind amtliche
  Werke ohne Urheberrecht (§ 5 UrhG). Namen einzelner Abgeordneter werden vorher entfernt,
  übrig bleibt die Fraktion.
- OpenAlex: Kurzfassungen der Fachartikel, nur an Anbieter, die nicht mit Anfragen trainieren.

Die Texte werden in nummerierte Textstellen zerlegt. Das Sprachmodell soll jede Aussage mit
genau einer Textstelle und einem wörtlichen Zitat daraus belegen. Danach prüft PRISM jedes
Zitat gegen die Textstelle. Was nicht passt, wird für die Redaktion markiert. Veröffentlicht
wird nichts automatisch.
"""

from __future__ import annotations

import hashlib
import json
import logging
import re
from datetime import timedelta
from urllib.parse import urlencode

from . import embed, llm
from .config import Settings
from .knowledge import Knowledge
from .store import Store, iso, now

log = logging.getLogger("prism_ingest")

MAX_PER_DAY = 16  # Entwürfe mit Aussagen; Versuche ohne begrenzt der Takt (Limit je Export)
MIN_CORE_OUTLETS = 5  # nur Themen, über die viele Kernquellen berichten
REFRESH = timedelta(hours=24)
RETRY_EMPTY = timedelta(hours=6)  # Versuch ohne passende Quelle: später mit neuen Vorschlägen noch einmal
# Themen-IDs ändern sich, wenn der älteste Artikel aus dem Zeitfenster fällt. Ein Entwurf gehört
# zu dem Thema, das den größten Teil seiner Artikel enthält, mindestens diesen Anteil.
MIN_OVERLAP = 0.3
MAX_PASSAGES = 28
PER_SOURCE = 6
PASSAGE_CHARS = 700
DOCS_PER_VORGANG = 2
SECTIONS = ("Warum ist das relevant?", "Was sagt die Wissenschaft?", "Zahlen und Fakten", "Perspektiven")
EVIDENCE = ("gut-belegt", "begrenzt", "umstritten", "prognose", "meinung")
# Welche Drucksachen eines Vorgangs zuerst: Antworten und Gesetzentwürfe enthalten am meisten Fakten
DOC_ORDER = ("Antwort", "Gesetzentwurf", "Beschlussempfehlung und Bericht", "Bericht", "Unterrichtung",
             "Antrag", "Entschließungsantrag", "Kleine Anfrage", "Große Anfrage")
# Fragen für die Fragestunde: viele Themen auf einmal, je Frage mit Namen der Abgeordneten
SKIP_TYPES = {"Fragen"}
# Drucksachen, die die Sicht ihrer Urheber wiedergeben, nicht festgestellte Tatsachen
POSITION_TYPES = {"Antrag": "einem Antrag", "Entschließungsantrag": "einem Entschließungsantrag",
                  "Kleine Anfrage": "einer Kleinen Anfrage", "Große Anfrage": "einer Großen Anfrage",
                  "Änderungsantrag": "einem Änderungsantrag"}  # Drucksachentyp → „Stammt aus …“
MIN_QUOTE_WORDS = 6

SYSTEM = """Du bereitest für die Redaktion von PRISM den Entwurf einer Wissenskarte vor. PRISM erklärt aktuelle Themen sachlich, ausgewogen und belegt jede Aussage. Eine Redakteurin prüft jede Aussage, bevor etwas erscheint.

Regeln:
1. Verwende ausschließlich die nummerierten Textstellen. Kein Vorwissen, keine Vermutungen, keine Aussagen über das aktuelle Ereignis selbst: Medientexte liegen dir nicht vor.
2. Prüfe zuerst jede Quelle: Passt sie zum Thema? Sie passt, wenn sie Hintergrund dazu liefert: dieselbe Sache oder dasselbe Politikfeld, frühere oder vergleichbare Maßnahmen, Zahlen, Studien oder Positionen dazu. Das aktuelle Ereignis selbst muss sie nicht behandeln, sie darf auch älter sein. Sie passt nicht, wenn nur ein Wort übereinstimmt, etwa derselbe Name oder Ort bei anderem Inhalt. Nicht passende Quellen nicht verwenden.
3. Jede Aussage ist ein bis zwei Sätze lang, neutral und auf Deutsch. Bei Forderungen, Bewertungen und Positionen steht dabei, wer sie vertritt, etwa „Die Fraktion Die Linke fordert …“ oder „Die Bundesregierung erklärt …“.
4. Anträge, Anfragen und Entschließungsanträge geben die Sicht ihrer Urheber wieder (siehe Quellenliste). Alles daraus, auch Zahlen und Tatsachen, ist als deren Darstellung zu kennzeichnen („laut Antrag der Fraktion …“) und hat die Evidenz „meinung“.
5. Jede Aussage belegt genau eine Textstelle (Feld „textstelle“, z. B. „Q2.4“) mit einem wörtlichen Zitat daraus (Feld „zitat“, 8 bis 25 Wörter, unverändert abgeschrieben). Das Zitat muss die ganze Aussage tragen.
6. Evidenz je Aussage: „gut-belegt“ (amtliche Zahlen, Gesetzestext, Feststellung der Bundesregierung, Befund einer Übersichtsarbeit), „begrenzt“ (einzelne Studie, vorläufige Daten), „umstritten“ (Quellen widersprechen sich), „prognose“ (Erwartungen, Schätzungen für die Zukunft), „meinung“ (Forderungen, Bewertungen, Anträge von Fraktionen).
7. Abschnitte: „Warum ist das relevant?“, „Was sagt die Wissenschaft?“, „Zahlen und Fakten“, „Perspektiven“. Positionen verschiedener Seiten gehören zu „Perspektiven“; gib dort jeder Seite Raum, die in den Quellen vorkommt.
8. Titel, Teaser und Relevanz sind neutral und übernehmen keine Wertungen aus den Quellen.
9. Vier bis zehn Aussagen. Lieber weniger und gut belegt. Passt keine Quelle, gib eine leere Liste zurück.

Antworte nur mit einem JSON-Objekt dieser Form:
{"quellen": [{"id": "Q1", "passt": true, "grund": "kurz"}],
 "titel": "sachlicher Titel der Karte",
 "teaser": "ein Satz, worum es geht",
 "relevanz": "ein Satz, warum das Thema wichtig ist",
 "aussagen": [{"abschnitt": "Perspektiven", "text": "…", "textstelle": "Q1.2", "zitat": "…", "evidenz": "meinung"}],
 "offene_fragen": ["Was die Quellen nicht beantworten …"]}"""


# ---------- Quellen ----------

def _clean_dip(text: str) -> str:
    """Kopfzeilen, Silbentrennung und Abgeordnetennamen aus Drucksachen entfernen."""
    text = re.sub(r"(\w)-\s*\n\s*([a-zäöüß])", r"\1\2", text)
    lines = []
    for line in text.splitlines():
        line = line.strip()
        if re.fullmatch(r"(Deutscher Bundestag|Drucksache \d+/\d+|\d+\. Wahlperiode|\d{1,2}\.\d{1,2}\.\d{4}|"
                        r"Drucksache \d+/\d+\s*[–-]\s*\d+\s*[–-]\s*Deutscher Bundestag\s*[–-]\s*\d+\. Wahlperiode|"
                        r"Deutscher Bundestag\s*[–-]\s*\d+\. Wahlperiode\s*[–-]\s*\d+\s*[–-]\s*Drucksache \d+/\d+)", line):
            continue
        lines.append(line)
    return _without_names(" ".join(lines))


# Name einer Person: optional Titel, dann ein bis vier großgeschriebene Wörter (auch „von“, „zu“ …)
_NAME = r"(?:(?:Dr|Prof)\.\s*(?:h\.\s*c\.\s*)?)*[A-ZÄÖÜ][\w'’-]+(?:\s+(?:(?:von|van|de|zu|der|den|dem)\s+)*[A-ZÄÖÜ][\w'’-]+){0,3}"
_ROLE = r"(?:Parlamentarischen\s+)?(?:Staatssekretär(?:s|in)|Staatsminister(?:s|in)|Bundesminister(?:s|in))"


def _without_names(text: str, header: bool = True) -> str:
    """Datensparsam: einzelne Abgeordnete und Regierungsmitglieder weglassen, Fraktion und Amt genügen.

    `header=False` für schon bereinigte Texte: Die Regel für den Kopf einer Kleinen Anfrage
    träfe dort sonst eine spätere Stelle und schnitte Text heraus.
    """
    text = re.sub(r"\s+", " ", text).strip()
    # Kopf einer Kleinen Anfrage: „der Abgeordneten A, B, C und der Fraktion …“
    if header:
        head, rest = text[:2500], text[2500:]
        text = re.sub(r"der Abgeordneten\b.{0,1500}?(?:\s(?:und\s+)?der\s+Fraktion)", "der Fraktion", head, count=1) + rest
    # Verzeichnis der Fragenden: „Name, Vorname, Dr. (Fraktion) . . . . 101“
    text = re.sub(r"[A-ZÄÖÜ][\w'’-]+(?:\s[\w'’-]+){0,2},\s[A-ZÄÖÜ][\w'’ .,-]{1,40}?\s*\([^()]{2,40}\)\s*(?:\.\s*){2,}\d+\s*",
                  "", text)
    # Schriftliche Fragen: „14. Abgeordneter Vorname Name (Fraktion)“
    text = re.sub(rf"\bAbgeordnete[rn]?\s+{_NAME}\s*\(([^()]{{2,40}})\)", r"Frage aus der Fraktion \1:", text)
    # Verweise: „Schriftliche Frage 74 der Abgeordneten Vorname Name auf Bundestagsdrucksache …“
    text = re.sub(rf"\b(der|des|dem)\s+(Abgeordnete[nr]?)\s+{_NAME}(?=\s+(?:auf|vom|zu|in|an|aus)\b|[,.;)])", r"\1 \2", text)
    # „Antwort des Parlamentarischen Staatssekretärs Vorname Name vom …“
    return re.sub(rf"\b(des|der)\s+({_ROLE})\s+{_NAME}(?=\s+vom\b|\s+auf\b|[,.])", r"\1 \2", text)


def _chunks(text: str, size: int = PASSAGE_CHARS) -> list[str]:
    sentences = re.split(r"(?<=[.!?:;])\s+(?=[A-ZÄÖÜ0-9„\"(•–-])", text)
    out, cur = [], ""
    for s in sentences:
        if cur and len(cur) + len(s) > size:
            out.append(cur.strip())
            cur = ""
        cur += " " + s
    if cur.strip():
        out.append(cur.strip())
    return [c for c in out if len(c) > 40]


def _abstract(inverted: dict | None) -> str:
    if not inverted:
        return ""
    words = sorted((pos, w) for w, positions in inverted.items() for pos in positions)
    return " ".join(w for _, w in words)


class Sources:
    def __init__(self, store: Store, settings: Settings):
        self.k = Knowledge(store, settings)
        self.k.budget = 40

    def dip(self, s: dict) -> list[dict]:
        vid = s["url"].rstrip("/").rsplit("/", 1)[-1]
        headers = {"Authorization": f"ApiKey {self.k.dip_key}"}
        base = "https://search.dip.bundestag.de/api/v1"

        def positions():
            data = self.k._get_json(f"{base}/vorgangsposition?{urlencode({'f.vorgang': vid, 'format': 'json'})}", headers)
            if data is None:
                return None
            return [{"id": (p.get("fundstelle") or {}).get("id"), "typ": (p.get("fundstelle") or {}).get("drucksachetyp")
                     or p.get("vorgangsposition"), "datum": p.get("datum"), "pdf": (p.get("fundstelle") or {}).get("pdf_url"),
                     "nummer": (p.get("fundstelle") or {}).get("dokumentnummer"),
                     "urheber": [u if isinstance(u, str) else u.get("titel") for u in
                                 (p.get("fundstelle") or {}).get("urheber") or p.get("urheber") or []]}
                    for p in data.get("documents", []) if p.get("dokumentart") == "Drucksache"]

        docs = [d for d in self.k._cached("dip-vorgang", vid, positions) or [] if d["id"] and d["typ"] not in SKIP_TYPES]
        rank = {t: i for i, t in enumerate(DOC_ORDER)}
        docs.sort(key=lambda d: (rank.get(d["typ"], len(DOC_ORDER)), d["datum"] or ""))
        out = []
        for d in docs[:DOCS_PER_VORGANG]:
            def text(doc_id=d["id"]):
                data = self.k._get_json(f"{base}/drucksache-text?{urlencode({'f.id': doc_id, 'format': 'json'})}", headers)
                if data is None:
                    return None
                found = data.get("documents") or [{}]
                return {"text": _clean_dip(found[0].get("text") or ""), "titel": found[0].get("titel", "")}
            t = self.k._cached("dip-text", str(d["id"]), text)
            if not t or not t["text"]:
                continue
            who = ", ".join(u for u in d["urheber"] if u) or "Deutscher Bundestag"
            out.append({"provider": "Bundestag-DIP", "title": f"{d['typ']} {d['nummer']}: {_without_names(t['titel'] or s['title'])}",
                        "url": d["pdf"] or s["url"], "date": d["datum"], "kind": d["typ"], "detail": who,
                        "attribution": "Deutscher Bundestag/Bundesrat – DIP",
                        "text": _without_names(t["text"], header=False)})  # auch ältere Einträge im Cache
        return out

    def openalex(self, s: dict) -> list[dict]:
        wid = s["url"]

        def fetch():
            ref = wid.replace("https://doi.org/", "doi:") if "doi.org" in wid else wid.rsplit("/", 1)[-1]
            params = {"select": "id,display_name,publication_year,doi,abstract_inverted_index,authorships"}
            if self.k.mailto:
                params["mailto"] = self.k.mailto
            data = self.k._get_json(f"https://api.openalex.org/works/{ref}?{urlencode(params)}")
            if data is None:
                return None
            authors = [a.get("author", {}).get("display_name") for a in data.get("authorships", [])][:3]
            return {"abstract": _abstract(data.get("abstract_inverted_index")), "authors": [a for a in authors if a]}

        w = self.k._cached("openalex-work", wid, fetch)
        if not w or not w["abstract"]:
            return []
        who = ", ".join(w["authors"]) + (" u. a." if len(w["authors"]) == 3 else "")
        return [{"provider": "OpenAlex", "title": s["title"], "url": s["url"], "date": s.get("date"), "kind": s.get("kind"),
                 "detail": " · ".join(x for x in (who, s.get("detail")) if x), "text": w["abstract"]}]


def _select(query: str, sources: list[dict], settings: Settings) -> list[dict]:
    """Nummerierte Textstellen, die am besten zum Thema passen, je Quelle höchstens PER_SOURCE."""
    passages = []
    for i, src in enumerate(sources, 1):
        for j, chunk in enumerate(_chunks(src["text"]), 1):
            passages.append({"id": f"Q{i}.{j}", "source": i - 1, "text": chunk})
    if not passages:
        return []
    vecs = embed.texts([query] + [p["text"] for p in passages], settings)
    if vecs is not None:
        scores = (vecs[1:] @ vecs[0]).tolist()
    else:
        terms = {t.lower() for t in re.findall(r"\w{4,}", query)}
        scores = [sum(t in p["text"].lower() for t in terms) for p in passages]
    for p, sc in zip(passages, scores):
        p["score"] = sc
    chosen, per = [], {}
    for p in sorted(passages, key=lambda p: -p["score"]):
        if per.get(p["source"], 0) < PER_SOURCE and len(chosen) < MAX_PASSAGES:
            chosen.append(p)
            per[p["source"]] = per.get(p["source"], 0) + 1
    return sorted(chosen, key=lambda p: (p["source"], int(p["id"].split(".")[1])))


def _prompt(topic: dict, sources: list[dict], passages: list[dict]) -> str:
    lines = [f"Thema aus der Medienbeobachtung: {topic['label']}",
             f"Begriffe: {', '.join(topic.get('terms') or topic.get('labelTerms') or [])}", "", "Quellen:"]
    for i, s in enumerate(sources, 1):
        lines.append(f"Q{i}: {s['provider']} · {s['kind'] or ''} · {s['title']} · {s['detail'] or ''} · {s['date'] or ''}")
    lines += ["", "Textstellen:"]
    lines += [f"[{p['id']}] {p['text']}" for p in passages]
    return "\n".join(lines)


# ---------- Prüfen ----------

def _norm(text: str) -> str:
    return re.sub(r"\s+", " ", re.sub(r"[„“”\"'‚‘’«»]", "", text.lower())).strip()


def _support(quote: str, passage: str) -> tuple[float, str | None]:
    q, p = _norm(quote), _norm(passage)
    if not q:
        return 0.3, "Kein Zitat angegeben. Beleg von Hand prüfen."
    if q in p:
        if len(q.split()) < MIN_QUOTE_WORDS:
            return 0.6, "Zitat sehr kurz. Prüfen, ob die Textstelle die ganze Aussage trägt."
        return 0.9, None
    words = [w for w in re.findall(r"\w+", q) if len(w) > 3]
    hit = sum(w in p for w in words) / len(words) if words else 0.0
    if hit >= 0.8:
        return 0.7, "Zitat nicht wörtlich in der Textstelle, aber fast alle Wörter. Abgleichen."
    return 0.3, "Zitat steht so nicht in der Textstelle. Aussage genau prüfen."


def _position_flag(claim: dict, source: dict) -> str | None:
    """Aussagen aus Anträgen und Anfragen müssen ihre Urheber nennen und als Meinung gelten."""
    if source.get("kind") not in POSITION_TYPES:
        return None
    names = {w.lower() for w in re.findall(r"[A-ZÄÖÜ][\wäöüß]{2,}", source.get("detail") or "")} - {
        "fraktion", "fraktionen", "gruppe", "deutscher", "bundestag", "die", "der", "das", "und"}
    if {"cdu", "csu"} & names:
        names.add("union")
    text = claim["text"].lower()
    origin = POSITION_TYPES[source["kind"]]
    if names and not any(re.search(rf"\b{re.escape(n)}\b", text) for n in names):
        return f"Stammt aus {origin} ({source['detail']}). Als deren Sicht kennzeichnen."
    if claim["aiEvidence"] != "meinung":
        return f"Stammt aus {origin}: Evidenzstatus „Meinungsäußerung“ prüfen."
    return None


def _check(data: dict) -> None:
    if not isinstance(data.get("aussagen"), list):
        raise ValueError("Feld „aussagen“ fehlt")


def build(topic: dict, store: Store, settings: Settings, only_dip: bool = False) -> dict | None:
    src = Sources(store, settings)
    sources = []
    for s in (topic.get("knowledge") or {}).get("sources", []):
        if s["provider"] == "Bundestag-DIP":
            sources += src.dip(s)
        elif s["provider"] == "OpenAlex" and not only_dip:
            sources += src.openalex(s)
    query = f"{topic['label']} {' '.join(topic.get('terms') or [])}"
    passages = _select(query, sources, settings)
    if not passages:
        return None
    data, provider = llm.complete_json(SYSTEM, _prompt(topic, sources, passages), _check)

    by_id = {p["id"]: p for p in passages}
    claims = []
    for n, a in enumerate(data.get("aussagen") or [], 1):
        if not isinstance(a, dict) or not str(a.get("text", "")).strip():
            continue
        p = by_id.get(str(a.get("textstelle", "")).strip().strip("[]"))
        evidence = a.get("evidenz") if a.get("evidenz") in EVIDENCE else "begrenzt"
        section = a.get("abschnitt") if a.get("abschnitt") in SECTIONS else SECTIONS[0]
        claim = {"id": f"c{n}", "section": section, "text": a["text"].strip(), "aiEvidence": evidence,
                 "aiSupport": 0.0, "source": None}
        if p is None:
            claim["flag"] = "Die angegebene Textstelle gibt es nicht. Aussage hat keinen Beleg."
        else:
            s = sources[p["source"]]
            claim["aiSupport"], flag = _support(str(a.get("zitat", "")), p["text"])
            claim["source"] = {"provider": s["provider"], "title": s["title"], "excerpt": p["text"],
                               "quote": str(a.get("zitat", "")), "url": s["url"], "passage": p["id"]}
            position = _position_flag(claim, s)
            if position:
                claim["aiSupport"] = min(claim["aiSupport"], 0.6)
                flag = f"{flag} {position}" if flag else position
            if flag:
                claim["flag"] = flag
        claims.append(claim)

    fits = {str(q.get("id")): q for q in data.get("quellen") or [] if isinstance(q, dict)}
    return {
        "topicId": topic["id"],
        "label": topic["label"],
        "generatedAt": iso(now()),
        "model": provider.label,
        "title": str(data.get("titel") or topic["label"]),
        "teaser": str(data.get("teaser") or ""),
        "relevance": str(data.get("relevanz") or ""),
        "claims": claims,
        "openQuestions": [str(q) for q in data.get("offene_fragen") or [] if str(q).strip()],
        "sources": [{k: v for k, v in s.items() if k != "text"} | {
            "id": f"Q{i}", "fits": bool(fits.get(f"Q{i}", {}).get("passt", True)),
            "reason": str(fits.get(f"Q{i}", {}).get("grund", ""))} for i, s in enumerate(sources, 1)],
        "passages": len(passages),
    }


# ---------- Auswahl und Ablauf ----------

def _keys(topic: dict) -> set[str]:
    return {hashlib.sha1(a["url"].encode()).hexdigest()[:12] for a in topic.get("articles", [])}


def assign(topics: list[dict], index: dict[str, dict]) -> dict[str, str]:
    """Thema-ID → ID des neuesten passenden Entwurfs."""
    keys = {t["id"]: _keys(t) for t in topics}
    best: dict[str, tuple[str, str]] = {}  # Thema → (Erzeugungszeit, Entwurf)
    for draft_id, d in index.items():
        if not d["articles"]:
            continue
        tid, share = max(((tid, len(d["articles"] & k) / len(d["articles"])) for tid, k in keys.items()),
                         key=lambda x: x[1], default=(None, 0.0))
        if tid and share >= MIN_OVERLAP and (tid not in best or best[tid][0] < d["generatedAt"]):
            best[tid] = (d["generatedAt"], draft_id)
    return {tid: draft_id for tid, (_, draft_id) in best.items()}


def eligible(topics: list[dict]) -> list[dict]:
    return [t for t in topics if not t.get("offTopic") and t.get("knowledge", {}).get("sources")
            and len(t["coverage"]["outletIds"]) >= MIN_CORE_OUTLETS]


def generate(topics: list[dict], store: Store, settings: Settings, limit: int, only: str | None = None,
             only_dip: bool = False) -> tuple[list[dict], str | None]:
    """Erzeugt bis zu `limit` neue Entwürfe für die meistbeachteten Themen.

    Gibt die neuen Entwürfe zurück und, wenn kein Anbieter geantwortet hat, die Fehler.
    """
    index = store.draft_index()
    since, retry = iso(now() - REFRESH), iso(now() - RETRY_EMPTY)
    recent = {i: d for i, d in index.items() if d["generatedAt"] >= (since if d["claims"] else retry)}
    covered = assign(topics, recent)  # Themen mit frischem Entwurf
    # Versuche ohne Aussagen (keine Quelle passt) zählen nicht zum Tageslimit, sperren das Thema aber
    budget = min(limit, MAX_PER_DAY - sum(1 for d in recent.values() if d["claims"]))
    made: list[dict] = []
    for t in eligible(topics) if not only else [t for t in topics if t["id"] == only]:
        if len(made) >= budget:
            break
        if t["id"] in covered and not only:
            continue
        try:
            draft = build(t, store, settings, only_dip)
        except llm.NoAnswer as e:
            log.warning("Kein Entwurf für %s: %s", t["label"], e)
            return made, str(e)  # alle Anbieter erschöpft, im nächsten Lauf weiter
        if draft is None:
            log.info("Keine Textstellen für %s", t["label"])
            continue
        store.save_draft(t["id"], draft["generatedAt"], draft["model"], len(draft["claims"]), sorted(_keys(t)),
                         json.dumps(draft, ensure_ascii=False))
        if not store.pg:
            path = settings.data_dir / "drafts" / f"{t['id']}.json"
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text(json.dumps(draft, ensure_ascii=False, indent=1), encoding="utf-8")
        made.append(draft)
    return made, None


def mark(topics: list[dict], store: Store) -> None:
    """Hängt an jedes Thema mit Entwurf einen kurzen Hinweis für das Live-Radar."""
    index = store.draft_index()
    for t in topics:
        t.pop("draft", None)
    by_id = {t["id"]: t for t in topics}
    for tid, draft_id in assign(topics, index).items():
        d = index[draft_id]
        by_id[tid]["draft"] = {"id": draft_id, "generatedAt": d["generatedAt"], "model": d["model"], "claims": d["claims"]}
