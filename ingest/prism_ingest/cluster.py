"""Themenerkennung aus Begriffen und Bedeutung.

Jeder Artikel wird als gewichteter Begriffsvektor dargestellt (TF-IDF über
Überschrift, Dachzeile, Schlagworte und URL-Slug). Dazu kommt, wo die Quelle es
erlaubt, ein Bedeutungsvektor der Überschrift aus einem kleinen lokalen Sprachmodell
(siehe embed.py). Die Ähnlichkeit ist dann je zur Hälfte Begriff und Bedeutung, sonst
nur Begriff. Artikel werden in zeitlicher Reihenfolge dem ähnlichsten Thema zugeordnet
oder eröffnen ein neues. Danach werden sehr ähnliche Themen zusammengeführt.

Die Schwellen sind an bewerteten Artikelpaaren gemessen (`python -m prism_ingest bewerten`).
"""

from __future__ import annotations

import hashlib
import math
from collections import Counter, defaultdict
from dataclasses import dataclass, field

import numpy as np

from .store import Item
from .text import OFF_TOPIC, SECTION_HINTS, clean_keyword, fold, section_hint, split_kicker, tokens, url_parts

WEIGHT = {"kicker": 1.5, "title": 1.0, "keyword": 1.2, "slug": 0.5}
MAX_TERM_WEIGHT = 3.0
MAX_DF_RATIO = 0.1  # Begriffe in mehr als 10 % der Artikel sind zu allgemein
# Nur Begriffe: für Quellen ohne Bedeutungsvektor und wenn das Modell fehlt
JOIN_THRESHOLD = 0.30
MERGE_THRESHOLD = 0.40
# Begriffe und Bedeutung, siehe ingest/README.md („Bündelung messen“)
SEMANTIC_WEIGHT = 0.5
MIXED_JOIN = 0.42
MIXED_MERGE = 0.45
DUPLICATE_JACCARD = 0.6
CATEGORIES = {"politik", "gesellschaft", "wirtschaft", "wissenschaft", "technologie"}


@dataclass
class Doc:
    item: Item
    group: str
    weights: Counter
    surfaces: dict[str, Counter]
    hint: str | None
    title_terms: frozenset[str]
    vec: dict[str, float] = field(default_factory=dict)
    emb: np.ndarray | None = None  # Bedeutungsvektor, normiert


@dataclass
class Topic:
    docs: list[Doc] = field(default_factory=list)
    centroid: dict[str, float] = field(default_factory=lambda: defaultdict(float))
    norm2: float = 0.0

    def add(self, doc: Doc) -> None:
        dot = sum(self.centroid.get(t, 0.0) * w for t, w in doc.vec.items())
        self.norm2 += 2 * dot + sum(w * w for w in doc.vec.values())
        for t, w in doc.vec.items():
            self.centroid[t] += w
        self.docs.append(doc)

    def similarity(self, vec: dict[str, float]) -> float:
        if self.norm2 <= 0:
            return 0.0
        return sum(self.centroid.get(t, 0.0) * w for t, w in vec.items()) / math.sqrt(self.norm2)

    def unit_centroid(self) -> dict[str, float]:
        n = math.sqrt(self.norm2) or 1.0
        return {t: w / n for t, w in self.centroid.items()}

    # ---------- Auswertung ----------

    @property
    def outlets(self) -> set[str]:
        return {d.item.source_id for d in self.docs}

    def outlets_in(self, group: str) -> set[str]:
        return {d.item.source_id for d in self.docs if d.group == group}

    @property
    def id(self) -> str:
        first = min(self.docs, key=lambda d: (d.item.ts, d.item.url))
        return hashlib.sha1(first.item.url.encode()).hexdigest()[:10]

    def label_terms(self, n: int = 3) -> list[str]:
        """Bezeichnung aus den gewichtigsten Begriffen; Namen wie „Harry Potter“ bleiben zusammen."""
        terms = self._top_terms(n + 3)
        titles = [d.item.title.lower() for d in self.docs]
        i = 0
        while i < len(terms):
            for j in range(len(terms)):
                if i == j:
                    continue
                pair = f"{terms[i]} {terms[j]}"
                adjacent = sum(pair.lower() in t for t in titles)
                both = sum(terms[i].lower() in t and terms[j].lower() in t for t in titles)
                # nur wenn die Wörter fast immer direkt hintereinander stehen
                if adjacent >= 2 and adjacent >= 0.6 * both:
                    terms[i] = pair
                    del terms[j]
                    break
            else:
                i += 1
        return terms[:n]

    def _top_terms(self, n: int) -> list[str]:
        """Die gewichtigsten Begriffe, bevorzugt Substantive (Großschreibung)."""
        surfaces: dict[str, Counter] = defaultdict(Counter)
        for d in self.docs:
            for stem, forms in d.surfaces.items():
                surfaces[stem].update(forms)
        out: list[str] = []
        for stem, _ in sorted(self.centroid.items(), key=lambda kv: -kv[1]):
            forms = surfaces.get(stem)
            if not forms:
                continue
            capitalized = [(c, f) for f, c in forms.items() if f[:1].isupper()]
            if not capitalized:
                continue
            form = max(capitalized)[1]
            if form.isupper() and len(form) > 4:
                form = form.capitalize()  # „KUBA“ in Versalien-Überschriften
            low = form.lower()
            if any(low in o.lower() for o in out):
                continue  # „Anhalt“ steckt schon in „Sachsen-Anhalt“
            covered = [o for o in out if o.lower() in low]
            if covered:
                # Kompositum ersetzt seine Teile: „Sachsen · Anhalt“ → „Sachsen-Anhalt“
                out[out.index(covered[0])] = form
                out = [o for o in out if o not in covered[1:]]
            else:
                out.append(form)
            if len(out) == n:
                break
        return out

    def category(self) -> tuple[str | None, str | None]:
        """Mehrheitsrubrik → (PRISM-Kategorie, Bereich außerhalb wie „sport“)."""
        votes = Counter(d.hint for d in self.docs if d.hint)
        if not votes:
            return None, None
        winner, count = votes.most_common(1)[0]
        if count < max(1, 0.3 * len(self.docs)):
            return None, None
        if winner in OFF_TOPIC:
            return None, winner
        return (winner if winner in CATEGORIES else None), None

    def agency_groups(self) -> list[dict]:
        """Medien, deren Artikel zu diesem Thema vollständig auf Agenturmeldungen beruhen."""
        by_outlet: dict[str, list[Doc]] = defaultdict(list)
        for d in self.docs:
            by_outlet[d.item.source_id].append(d)

        # Gleichlautende Überschriften bei verschiedenen Medien
        duplicate: set[str] = set()
        docs = [d for d in self.docs if len(d.title_terms) >= 4]
        for i, a in enumerate(docs):
            for b in docs[i + 1:]:
                if a.item.source_id == b.item.source_id:
                    continue
                jac = len(a.title_terms & b.title_terms) / len(a.title_terms | b.title_terms)
                if jac >= DUPLICATE_JACCARD:
                    duplicate.update((a.item.url, b.item.url))

        groups: dict[str, set[str]] = defaultdict(set)
        for outlet, ds in by_outlet.items():
            if all(d.item.agency or d.item.url in duplicate for d in ds):
                agencies = {d.item.agency for d in ds if d.item.agency}
                groups[agencies.pop() if len(agencies) == 1 else "Agentur (vermutet)"].add(outlet)
        result = []
        for agency, outlets in groups.items():
            if agency == "Agentur (vermutet)" and len(outlets) < 2:
                continue
            note = (
                f"Die Artikel dieser Medien tragen die Kennung „{agency}“."
                if agency != "Agentur (vermutet)"
                else "Gleichlautende Überschriften in mehreren Medien: vermutlich dieselbe Agenturmeldung."
            )
            result.append({"agency": agency, "outletIds": sorted(outlets), "note": note})
        return result


def _doc(item: Item, group: str) -> Doc:
    weights: Counter = Counter()
    surfaces: dict[str, Counter] = defaultdict(Counter)

    def add(text: str, kind: str, keep_surface: bool = True) -> None:
        for stem, raw in tokens(text):
            weights[stem] = min(weights[stem] + WEIGHT[kind], MAX_TERM_WEIGHT)
            if keep_surface:
                surfaces[stem][raw] += 1

    kicker, rest = split_kicker(item.title)
    add(kicker, "kicker")
    add(rest, "title")
    for kw in map(clean_keyword, item.keywords):
        if kw and fold(kw) not in SECTION_HINTS:  # Schlagwort „Panorama“ ist eine Rubrik, kein Thema
            add(kw, "keyword")
    slug, sections = url_parts(item.url)
    add(slug, "slug", keep_surface=False)
    title_terms = frozenset(s for s, _ in tokens(item.title))
    return Doc(item, group, weights, surfaces, section_hint(sections, item.keywords), title_terms)


def vectorize(items: list[Item], groups: dict[str, str]) -> list[Doc]:
    """Begriffsvektoren (TF-IDF, normiert) für alle Artikel im Zeitfenster."""
    docs = [_doc(it, groups.get(it.source_id, "test")) for it in items]
    n = len(docs)
    if n == 0:
        return []

    df: Counter = Counter()
    for d in docs:
        df.update(d.weights.keys())
    max_df = max(3, MAX_DF_RATIO * n)
    idf = {t: math.log(n / c) for t, c in df.items() if 2 <= c <= max_df}

    for d in docs:
        vec = {t: w * idf[t] for t, w in d.weights.items() if t in idf}
        norm = math.sqrt(sum(w * w for w in vec.values())) or 1.0
        d.vec = {t: w / norm for t, w in vec.items()}
    return docs


def cluster(items: list[Item], groups: dict[str, str]) -> list[Topic]:
    """Nur über Begriffe, ohne Bedeutungsvektoren (für Tests und schnelle Prüfungen)."""
    return bundle(vectorize(items, groups))


def bundle(docs: list[Doc], join: float = JOIN_THRESHOLD, merge: float = MERGE_THRESHOLD,
           weight: float = SEMANTIC_WEIGHT, mixed_join: float = MIXED_JOIN,
           mixed_merge: float = MIXED_MERGE) -> list[Topic]:
    """Bündelt die Artikel zu Themen. Die Schwellen sind Parameter, damit `bewerten` sie vergleichen kann.

    `join`/`merge` gelten für den Vergleich nur über Begriffe, `mixed_join`/`mixed_merge`
    für die Mischung, in die die Bedeutung mit `weight` eingeht. `weight=0` heißt: nur Begriffe.
    """
    docs = sorted((d for d in docs if d.vec or (weight and d.emb is not None)), key=lambda d: d.item.ts)
    # Zeile in E je Artikel mit Bedeutungsvektor
    rows = {k: r for r, k in enumerate(k for k, d in enumerate(docs) if weight and d.emb is not None)}
    E = np.array([docs[k].emb for k in rows], dtype=np.float32) if rows else np.zeros((0, 1), np.float32)
    S = E @ E.T  # Ähnlichkeit je Artikelpaar

    # 1. Artikel nacheinander dem ähnlichsten Thema zuordnen
    topics: list[Topic] = []
    index: dict[str, set[int]] = defaultdict(set)
    sem_norm2: list[float] = []  # Quadrat der Länge der Vektorsumme je Thema
    seen_rows: list[int] = []
    seen_topics: list[int] = []
    for k, d in enumerate(docs):
        lexical = {i: topics[i].similarity(d.vec) for i in {i for t in d.vec for i in index[t]}}
        r = rows.get(k)
        dots = semantic = None
        if r is not None and seen_rows:
            dots = np.bincount(seen_topics, weights=S[r, seen_rows], minlength=len(topics))
            norm2 = np.array(sem_norm2)
            semantic = np.divide(dots, np.sqrt(norm2), out=np.zeros_like(dots), where=norm2 > 0)
        candidates = set(lexical)
        if semantic is not None:
            candidates |= set(np.flatnonzero(weight * semantic >= mixed_join).tolist())
        best, best_score = None, 0.0
        for i in sorted(candidates):
            if semantic is not None and sem_norm2[i] > 0:
                score = (weight * semantic[i] + (1 - weight) * lexical.get(i, 0.0)) / mixed_join
            else:
                score = lexical.get(i, 0.0) / join
            if score > best_score:
                best, best_score = i, score
        if best is None or best_score < 1.0:
            topics.append(Topic())
            sem_norm2.append(0.0)
            best = len(topics) - 1
        topics[best].add(d)
        if r is not None:
            dot = float(dots[best]) if dots is not None and best < len(dots) else 0.0
            sem_norm2[best] += 2 * dot + 1.0
            seen_rows.append(r)
            seen_topics.append(best)
        for t in d.vec:
            index[t].add(best)

    # 2. Sehr ähnliche Themen zusammenführen
    multi = [i for i, tp in enumerate(topics) if len(tp.docs) > 1]
    pos = {i: a for a, i in enumerate(multi)}
    units = {i: topics[i].unit_centroid() for i in multi}
    top_index: dict[str, set[int]] = defaultdict(set)
    for i in multi:
        for t, _ in sorted(units[i].items(), key=lambda kv: -kv[1])[:15]:
            top_index[t].add(i)
    sums = np.zeros((len(topics), E.shape[1]), dtype=np.float32)
    if seen_rows:
        np.add.at(sums, seen_topics, E[seen_rows])
    C = sums[multi]
    norms = np.linalg.norm(C, axis=1)
    has_sem = norms > 0
    C = C / np.maximum(norms, 1e-12)[:, None]
    CC = C @ C.T
    parent = {i: i for i in multi}

    def root(i: int) -> int:
        while parent[i] != i:
            parent[i] = parent[parent[i]]
            i = parent[i]
        return i

    for i in multi:
        a = pos[i]
        partners = {j for t in units[i] for j in top_index.get(t, ()) if j > i}
        if has_sem[a]:
            partners |= {multi[b] for b in np.flatnonzero(weight * CC[a] >= mixed_merge).tolist() if multi[b] > i}
        for j in partners:
            b = pos[j]
            lex = sum(w * units[j].get(t, 0.0) for t, w in units[i].items())
            if has_sem[a] and has_sem[b]:
                close = weight * CC[a, b] + (1 - weight) * lex >= mixed_merge
            else:
                close = lex >= merge
            if close:
                parent[root(j)] = root(i)

    merged: dict[int, Topic] = {}
    for i, tp in enumerate(topics):
        r = root(i) if i in parent else i
        target = merged.setdefault(r, Topic())
        for d in tp.docs:
            target.add(d)
    return list(merged.values())
