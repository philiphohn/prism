"""Export für den Prototyp: radar.json mit erkannten Themen, Medienabdeckung und Abrufstatus.

Überschriften und Teaser der Medien werden nicht exportiert. Die Oberfläche zeigt
eigene Themenbezeichnungen (aus Schlagworten gebildet) und Links zu den Artikeln.
"""

from __future__ import annotations

import json
import os
from collections import Counter
from datetime import timedelta

from . import drafts, embed
from .cluster import Topic, bundle, vectorize
from .config import Settings
from .fetch import targets
from .knowledge import enrich
from .store import Store, iso, now


def topics_in_window(store: Store, settings: Settings) -> tuple[list[Topic], int, bool]:
    """Themen im Zeitfenster, Zahl der Artikel und ob Bedeutungsvektoren mitgezählt haben."""
    since = now() - timedelta(hours=settings.window_hours)
    groups = {s.id: s.group for s in settings.sources}
    items = [i for i in store.items_since(since) if i.source_id in groups]
    docs = vectorize(items, groups)
    semantic = embed.attach(docs, settings)
    return bundle(docs), len(items), semantic


def _topic(tp: Topic, core_order: list[str]) -> dict:
    docs = sorted(tp.docs, key=lambda d: d.item.ts, reverse=True)
    category, off_topic = tp.category()
    counts = Counter(d.item.source_id for d in docs)
    core_ids = [sid for sid in core_order if sid in counts]
    first_seen = iso(min(d.item.ts for d in docs))
    label_terms = tp.label_terms(3)
    return {
        "id": tp.id,
        "label": " · ".join(label_terms) or "Ohne Bezeichnung",
        "labelTerms": label_terms,
        "terms": tp.label_terms(6),
        "category": category,
        "offTopic": off_topic,
        "firstSeen": first_seen,
        "lastSeen": iso(docs[0].item.ts),
        "articleCount": len(docs),
        "coverage": {
            "outletIds": core_ids,
            "articles": {sid: counts[sid] for sid in core_ids},
            "agencyClusters": tp.agency_groups(),
            "firstSeen": first_seen,
        },
        "testOutletIds": sorted(tp.outlets_in("test")),
        "articles": [
            {"sourceId": d.item.source_id, "url": d.item.url, "ts": iso(d.item.ts), "agency": d.item.agency}
            for d in docs
        ],
    }


def _outlet_status(store: Store, settings: Settings) -> dict[str, dict]:
    since = now() - timedelta(hours=settings.window_hours)
    in_window = store.counts_by_source(since)
    status: dict[str, dict] = {}
    for t in targets(settings):
        st = store.state(t.url)
        s = status.setdefault(t.source.id, {"lastFetch": None, "ok": True, "errors": [], "itemsInWindow": in_window.get(t.source.id, 0), "targets": 0})
        s["targets"] += 1
        if st is None:
            s["ok"] = False
            s["errors"].append(f"{t.url}: noch nicht abgerufen")
            continue
        if st["last_fetch"] and (s["lastFetch"] is None or st["last_fetch"] > s["lastFetch"]):
            s["lastFetch"] = st["last_fetch"]
        if st["last_error"]:
            s["ok"] = False
            s["errors"].append(f"{t.url}: {st['last_error']}")
    return status


def build(store: Store, settings: Settings, knowledge: bool = True) -> dict:
    core_order = [s.id for s in settings.sources if s.group == "kern"]
    topics, n_items, semantic = topics_in_window(store, settings)
    topics = [tp for tp in topics if len(tp.outlets) >= 2]
    data = [_topic(tp, core_order) for tp in topics]
    # Die Website zeigt Themen mit mindestens zwei Kernquellen; der Rest bläht den Export nur auf
    data = [t for t in data if len(t["coverage"]["outletIds"]) >= 2]
    data.sort(key=lambda t: (len(t["coverage"]["outletIds"]), len(t["testOutletIds"]), t["lastSeen"]), reverse=True)
    if knowledge:
        enrich(data, store, settings)  # Ebene 2: Vorschläge für Fachquellen
    drafts.mark(data, store)  # Ebene 3: Hinweis auf vorhandene Entwürfe
    status = _outlet_status(store, settings)
    return {
        "generatedAt": iso(now()),
        "windowHours": settings.window_hours,
        "userAgent": settings.user_agent,
        "stats": {
            "items": n_items,
            "topics": len(data),
            "sources": len(settings.sources),
            "semantic": semantic,  # Bündelung auch über Bedeutungsvektoren
        },
        "outlets": [
            {
                "id": s.id, "name": s.name, "group": s.group, "kind": s.kind, "spectrum": s.spectrum,
                "owner": s.owner, "llmAllowed": s.llm_allowed, "note": s.note, "status": status.get(s.id),
            }
            for s in settings.sources
        ],
        "topics": data,
    }


def write(store: Store, settings: Settings, knowledge: bool = True, data: dict | None = None) -> dict:
    data = data or build(store, settings, knowledge)
    text = json.dumps(data, ensure_ascii=False, separators=(",", ":"))
    store.save_radar(data["generatedAt"], text)  # Quelle für die Website auf Vercel
    if store.pg:
        return data
    path = settings.radar_path
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(".json.tmp")
    tmp.write_text(text, encoding="utf-8")
    os.replace(tmp, path)  # atomar, damit die Website nie eine halbe Datei liest
    return data
