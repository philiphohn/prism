"""Bündelung messen: Stichprobe von Artikelpaaren, von Menschen bewertet.

`paare` zieht Paare von Artikeln aus verschiedenen Medien und schreibt sie in eine
CSV-Datei. Wer prüft, trägt je Paar ein, ob beide Artikel dasselbe Thema behandeln
(j/n, ? für unklar). `bewerten` misst damit jede Einstellung der Bündelung:

- Genauigkeit: Von den Paaren, die PRISM zusammenlegt, wie viele gehören wirklich
  zusammen? Fehler hier lassen ein Medium „berichten“, das es nicht tut.
- Vollständigkeit: Von den Paaren, die zusammengehören, wie viele legt PRISM
  zusammen? Fehler hier zerlegen ein Thema und erzeugen scheinbare blinde Flecken.

Gezogen wird geschichtet nach Ähnlichkeit und danach, ob die Einstellung beim Ziehen
die Artikel zusammenlegt. So landen vor allem Grenzfälle in der Stichprobe. Jede
Schicht wird beim Auswerten mit ihrem Anteil an allen Paaren gewichtet. Paare mit
fast keinen gemeinsamen Begriffen, die erst eine andere Einstellung zusammenlegt,
liegen in keiner Schicht. Für sie gelten Prüfpaare, die `paare --pruefen EINSTELLUNG`
genau aus solchen Paaren zieht (Schicht „neu-EINSTELLUNG“). Jede Serie von Prüfpaaren
deckt den Bereich ab, aus dem sie gezogen wurde. Legt eine andere Einstellung darüber
hinaus Paare zusammen, gilt dort der Anteil aller Prüfpaare. Fehlen Prüfpaare, wird
ersatzweise die Schicht „gleich-0“ verwendet. Die Spalte
„geschätzt“ zeigt, wie viele Paare das betrifft. Paare mit fast keinen gemeinsamen
Begriffen, die keine Einstellung zusammenlegt, gelten als verschiedene Themen.

`paare --mehr N` zieht dort nach, wo eine Schicht groß und ihr Ergebnis unsicher
ist. Das Intervall in `bewerten` zeigt, wie stark das Ergebnis vom Zufall der
Stichprobe abhängt.

Die CSV-Datei enthält Überschriften und Mediennamen und bleibt deshalb in
ingest/data/ (nicht versioniert).
"""

from __future__ import annotations

import csv
import math
import random
from collections import defaultdict
from collections.abc import Callable
from dataclasses import dataclass
from datetime import datetime, timedelta
from pathlib import Path

from . import embed
from .cluster import MIXED_JOIN, MIXED_MERGE, SEMANTIC_WEIGHT, Doc, Topic, bundle, vectorize
from .config import Settings
from .store import Store, iso, now, parse_iso

LOW = 0.1  # darunter: fast keine gemeinsamen Begriffe
BANDS = (0.0, LOW, 0.2, 0.35, 0.5, 1.01)
PER_STRATUM = 25
CHECK = "neu-"  # Prüfpaare: zusammengelegt erst durch eine andere Einstellung, kaum gemeinsame Begriffe
FIELDS = ["nr", "gleiches_thema", "medium_a", "titel_a", "medium_b", "titel_b", "aehnlichkeit",
          "schicht", "schicht_paare", "url_a", "url_b", "stand", "einstellung"]
YES, NO = {"j", "ja", "y", "1"}, {"n", "nein", "0"}
RESAMPLES = 300
MIN_CHECK = 10  # so viele Prüfpaare braucht ein Bereich für einen eigenen Anteil

Variant = Callable[[list[Doc]], list[Topic]]


def eval_path(settings: Settings) -> Path:
    return settings.data_dir / "eval" / "paare.csv"


def snapshot(store: Store, settings: Settings, at: datetime) -> list[Doc]:
    """Artikel, die zum Zeitpunkt `at` im Zeitfenster lagen. So bleibt eine Bewertung wiederholbar."""
    since = at - timedelta(hours=settings.window_hours)
    groups = {s.id: s.group for s in settings.sources}
    items = [i for i in store.items_since(since) if i.source_id in groups and i.first_seen <= at]
    docs = vectorize(items, groups)
    embed.attach(docs, settings)
    return docs


def _setting(text: str) -> Variant:
    """„Zuordnen/Zusammenführen“ nur über Begriffe, z. B. „0.30/0.40“, oder
    „Gewicht der Bedeutung/Zuordnen/Zusammenführen“, z. B. „0.50/0.42/0.55“."""
    values = [float(x) for x in text.split("/")]
    if len(values) == 2:
        return lambda docs: bundle(docs, values[0], values[1], weight=0)
    weight, join, merge = values[:3]
    return lambda docs: bundle(docs, weight=weight, mixed_join=join, mixed_merge=merge)


def current_name() -> str:
    return f"{SEMANTIC_WEIGHT:.2f}/{MIXED_JOIN:.2f}/{MIXED_MERGE:.2f}"


def variants(specs: list[str]) -> dict[str, Variant]:
    return {spec: _setting(spec) for spec in specs}


def grid(weights, joins, merges) -> list[str]:
    return [f"{w:.2f}/{j:.2f}/{m:.2f}" for w in weights for j in joins for m in merges]


# ---------- Paare und Schichten ----------

def _key(a: Doc, b: Doc) -> tuple[str, str]:
    return tuple(sorted((a.item.url, b.item.url)))  # type: ignore[return-value]


def _band(sim: float) -> int:
    return next(i for i in range(len(BANDS) - 1) if sim < BANDS[i + 1])


def similar_pairs(docs: list[Doc], low: float = LOW) -> dict[tuple[str, str], float]:
    """Kosinus-Ähnlichkeit aller Paare aus verschiedenen Medien ab `low`."""
    index: dict[str, list[int]] = defaultdict(list)
    for i, d in enumerate(docs):
        for t in d.vec:
            index[t].append(i)
    out: dict[tuple[str, str], float] = {}
    for i, d in enumerate(docs):
        dots: dict[int, float] = defaultdict(float)
        for t, w in d.vec.items():
            for j in index[t]:
                if j > i:
                    dots[j] += w * docs[j].vec[t]
        for j, sim in dots.items():
            if sim >= low and docs[j].item.source_id != d.item.source_id:
                out[_key(d, docs[j])] = sim
    return out


def _same_topic_pairs(topics: list[Topic]) -> set[tuple[str, str]]:
    pairs = set()
    for tp in topics:
        for i, a in enumerate(tp.docs):
            for b in tp.docs[i + 1:]:
                if a.item.source_id != b.item.source_id:
                    pairs.add(_key(a, b))
    return pairs


def _strata(similar: dict, same: set) -> dict[str, list[tuple[str, str]]]:
    strata: dict[str, list] = defaultdict(list)
    for key in similar.keys() | same:
        strata[f"{'gleich' if key in same else 'getrennt'}-{_band(similar.get(key, 0.0))}"].append(key)
    return strata


def _allocate(strata: dict[str, list], rows: list[dict], extra: int) -> dict[str, int]:
    """Neyman-Aufteilung: Schichten mit vielen Paaren und unsicherem Anteil bekommen mehr."""
    have, pos, labeled = defaultdict(int), defaultdict(int), defaultdict(int)
    for r in rows:
        have[r["schicht"]] += 1
        if r["label"] is not None:
            labeled[r["schicht"]] += 1
            pos[r["schicht"]] += r["label"]
    weight = {}
    for h, keys in strata.items():
        p = (pos[h] + 1) / (labeled[h] + 2)
        weight[h] = len(keys) * math.sqrt(p * (1 - p))
    total = len(rows) + extra
    add = {h: max(0, min(len(strata[h]) - have[h], round(total * w / sum(weight.values())) - have[h]))
           for h, w in weight.items()}
    scale = min(1.0, extra / (sum(add.values()) or 1))
    return {h: math.floor(n * scale) for h, n in add.items()}


def draw_pairs(store: Store, settings: Settings, extra: int | None = None, check: str | None = None,
               seed: int = 1) -> Path:
    """Neue Stichprobe (je Schicht gleich viele), mit `extra` gezielt nachziehen oder mit `check`
    Prüfpaare für die Paare ziehen, die erst diese Einstellung zusammenlegt."""
    path = eval_path(settings)
    rows = read_pairs(path) if extra else []
    at = parse_iso(rows[0]["stand"]) if rows else now()
    setting = rows[0]["einstellung"] if rows else current_name()
    docs = snapshot(store, settings, at)
    by_url = {d.item.url: d for d in docs}
    names = {s.id: s.name for s in settings.sources}
    similar = similar_pairs(docs)
    base_same = _same_topic_pairs(_setting(setting)(docs))
    if check:
        # Nur aus dem Bereich, den frühere Prüfserien noch nicht abdecken
        earlier: set = set()
        for h in {r["schicht"] for r in rows if r["schicht"].startswith(CHECK)}:
            try:
                earlier |= _outside(_setting(h[len(CHECK):])(docs), similar, base_same)
            except ValueError:
                pass
        strata = {CHECK + check: sorted(_outside(_setting(check)(docs), similar, base_same) - earlier)}
        quota = {CHECK + check: extra}
    else:
        strata = _strata(similar, base_same)
        quota = _allocate(strata, rows, extra) if extra else {h: PER_STRATUM for h in strata}

    rng = random.Random(seed + len(rows))
    taken = {(r["url_a"], r["url_b"]) for r in rows}
    new = []
    for h in sorted(strata):
        keys = [k for k in sorted(strata[h]) if k not in taken]
        for key in rng.sample(keys, min(quota.get(h, 0), len(keys))):
            a, b = by_url[key[0]], by_url[key[1]]
            new.append({
                "gleiches_thema": "", "medium_a": names[a.item.source_id], "titel_a": a.item.title,
                "medium_b": names[b.item.source_id], "titel_b": b.item.title,
                "aehnlichkeit": f"{similar.get(key, 0.0):.2f}", "schicht": h, "schicht_paare": len(strata[h]),
                "url_a": key[0], "url_b": key[1], "stand": iso(at), "einstellung": setting,
            })
    rng.shuffle(new)  # gemischt, damit die Reihenfolge das Urteil nicht lenkt
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, FIELDS, extrasaction="ignore")
        w.writeheader()
        for nr, row in enumerate(rows + new, 1):
            w.writerow({**row, "nr": nr})
    return path


# ---------- Auswerten ----------

@dataclass
class Score:
    name: str
    precision: float
    recall: float
    f1: float
    f1_range: tuple[float, float]  # 90-%-Intervall aus Wiederholungsstichproben
    delta_range: tuple[float, float]  # Unterschied zur ersten Variante, ebenso
    labeled: int
    topics: int
    assumed: int  # zusammengelegte Paare ohne Schicht, mit angenommenem Anteil bewertet


def read_pairs(path: Path) -> list[dict]:
    if not path.exists():
        raise SystemExit(f"{path} fehlt. Zuerst eine Stichprobe ziehen: python -m prism_ingest paare")
    with path.open(newline="", encoding="utf-8-sig") as f:
        rows = list(csv.DictReader(f))
    for r in rows:
        v = r["gleiches_thema"].strip().lower()
        r["label"] = True if v in YES else False if v in NO else None
    return rows


def _outside(topics: list[Topic], similar: dict, base_same: set) -> set[tuple[str, str]]:
    """Zusammengelegte Paare ohne gemeinsame Begriffe, die in keiner Schicht liegen."""
    return {key for key in _same_topic_pairs(topics) if key not in similar and key not in base_same}


def _extra_true(regions: list[tuple[int, list[bool]]], rest: int, inside: list[bool], fallback: list[bool]) -> float:
    """Geschätzte Zahl zusammengehöriger Paare unter denen außerhalb der Schichten.

    Je Bereich einer Prüfserie gilt deren Anteil, wenn genug Prüfpaare darin liegen. Sonst und
    für den Rest gilt der Anteil aller Prüfpaare in diesen Paaren, notfalls aller Prüfpaare.
    """
    base = inside if len(inside) >= MIN_CHECK else fallback
    default = sum(base) / len(base) if base else 0.0
    total = rest * default
    for size, labels in regions:
        total += size * (sum(labels) / len(labels) if len(labels) >= MIN_CHECK else default)
    return total


def _estimate(strata: dict[str, list[tuple[bool, bool]]], sizes: dict[str, int], extra: int, extra_true: float):
    """Gewichtete Schätzung aus (Urteil, zusammengelegt) je Schicht → Genauigkeit, Vollständigkeit, F1."""
    tp = pred = pos = 0.0
    for h, obs in strata.items():
        w = sizes[h] / len(obs)
        tp += w * sum(label and same for label, same in obs)
        pred += w * sum(same for _, same in obs)
        pos += w * sum(label for label, _ in obs)
    # Nur für die Genauigkeit: Die Vollständigkeit bezieht sich auf die Paare in den Schichten
    tp_all = tp + extra_true
    pred += extra
    p, r = (tp_all / pred if pred else 0.0), (tp / pos if pos else 0.0)
    return p, r, (2 * p * r / (p + r) if p + r else 0.0)


def _interval(values: list[float]) -> tuple[float, float]:
    values = sorted(values)
    return values[int(0.05 * len(values))], values[int(0.95 * len(values)) - 1]


def score(store: Store, settings: Settings, rows: list[dict], variants: dict[str, Variant]) -> list[Score]:
    labeled = [r for r in rows if r["label"] is not None]
    if not labeled:
        raise SystemExit("Noch keine Bewertungen: Spalte „gleiches_thema“ mit j oder n füllen.")
    docs = snapshot(store, settings, parse_iso(rows[0]["stand"]))
    present = {d.item.url for d in docs}
    labeled = [r for r in labeled if r["url_a"] in present and r["url_b"] in present]
    sizes = {r["schicht"]: int(r["schicht_paare"]) for r in labeled}
    by_stratum: dict[str, list[dict]] = defaultdict(list)
    for r in labeled:
        by_stratum[r["schicht"]].append(r)

    # Schichten beziehen sich auf die Einstellung beim Ziehen der Stichprobe
    similar = similar_pairs(docs)
    base_same = _same_topic_pairs(_setting(rows[0]["einstellung"])(docs))

    # Prüfserien in der Reihenfolge, in der sie gezogen wurden, mit dem Bereich, aus dem sie stammen
    series = sorted((h for h in by_stratum if h.startswith(CHECK)), key=lambda h: int(by_stratum[h][0]["nr"]))
    checks = {h: [((r["url_a"], r["url_b"]), r["label"]) for r in by_stratum.pop(h)] for h in series}
    pools = {}
    for h in series:
        try:
            pools[h] = _outside(_setting(h[len(CHECK):])(docs), similar, base_same)
        except ValueError:  # ältere Serie ohne Einstellung im Namen
            pools[h] = set()
    fallback = {"_low": [(None, r["label"]) for r in by_stratum.get("gleich-0", [])]} if not series else {}

    rng = random.Random(7)
    groups = {**{h: rs for h, rs in by_stratum.items()}, **checks, **fallback}
    resamples = [{h: [rng.randrange(len(rs)) for _ in rs] for h, rs in groups.items()} for _ in range(RESAMPLES)]

    def extra_true(outside: set, regions: list[tuple[str, set]], pick) -> float:
        rows_in = {h: [lab for key, lab in pick(h) if key in region] for h, region in regions}
        inside = [lab for h in series for key, lab in pick(h) if key in outside]
        every = [lab for h in [*series, *fallback] for _, lab in pick(h)]
        covered = sum(len(region) for _, region in regions)
        return _extra_true([(len(region), rows_in[h]) for h, region in regions], len(outside) - covered, inside, every)

    results, reference = [], None
    for name, variant in variants.items():
        topics = variant(docs)
        topic_of = {d.item.url: i for i, tp in enumerate(topics) for d in tp.docs}
        obs = {h: [(r["label"], topic_of.get(r["url_a"], -1) == topic_of.get(r["url_b"], -2)) for r in rs]
               for h, rs in by_stratum.items()}
        outside = _outside(topics, similar, base_same)
        regions, assigned = [], set()
        for h in series:
            region = (outside & pools[h]) - assigned
            assigned |= region
            regions.append((h, region))
        extra = len(outside)
        p, r, f1 = _estimate(obs, sizes, extra, extra_true(outside, regions, lambda h: groups[h]))
        boot = [_estimate({h: [obs[h][i] for i in s[h]] for h in obs}, sizes, extra,
                          extra_true(outside, regions, lambda h: [groups[h][i] for i in s[h]]))[2]
                for s in resamples]
        reference = reference or boot
        results.append(Score(name, p, r, f1, _interval(boot), _interval([b - a for a, b in zip(reference, boot)]),
                             len(labeled), sum(1 for t in topics if len(t.outlets) >= 2), extra))
    return results
