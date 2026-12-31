"""Bedeutungsvektoren für Überschriften, ergänzend zu den Begriffsvektoren.

Ein kleines offenes Sprachmodell (Apache 2.0) läuft auf dem eigenen Rechner bzw. im
GitHub-Runner. Keine Überschrift geht an einen fremden Dienst. Quellen mit
`llm_allowed = false` werden nicht eingebettet und nur über Begriffe gebündelt.

Fehlt das Paket fastembed oder lässt sich das Modell nicht laden, bündelt PRISM wie
vorher nur über Begriffe.
"""

from __future__ import annotations

import hashlib
import logging
import warnings
from collections.abc import Callable
from datetime import timedelta

from .config import Settings
from .store import now

log = logging.getLogger(__name__)

MODEL = "jinaai/jina-embeddings-v2-base-de"  # deutsch/englisch, 768 Dimensionen
# Vektoren bleiben so lange über das Zeitfenster hinaus im Zwischenspeicher
KEEP_EXTRA = timedelta(hours=24)

Embedder = Callable[[list[str]], "list"]


_model: Embedder | None = None


def _fastembed(settings: Settings) -> Embedder | None:
    global _model
    if _model is not None:
        return _model
    try:
        from fastembed import TextEmbedding
    except ImportError:
        log.warning("fastembed fehlt, Bündelung nur über Begriffe")
        return None
    try:
        with warnings.catch_warnings():  # Hinweis, dass fastembed fp32 statt fp16 rechnet
            warnings.simplefilter("ignore", UserWarning)
            model = TextEmbedding(MODEL, cache_dir=str(settings.data_dir / "models"))
    except Exception as e:  # Download oder Laden gescheitert: lieber ohne Vektoren weiter
        log.warning("Modell %s nicht ladbar (%s), Bündelung nur über Begriffe", MODEL, e)
        return None
    _model = lambda texts: list(model.embed(texts, batch_size=64))  # noqa: E731
    return _model


def texts(values: list[str], settings: Settings):
    """Normierte Bedeutungsvektoren für beliebige Texte (z. B. Textstellen), oder None ohne Modell."""
    import numpy as np

    embedder = _fastembed(settings)
    if embedder is None:
        return None
    vecs = np.asarray(embedder(values), dtype=np.float32)
    return vecs / np.maximum(np.linalg.norm(vecs, axis=1, keepdims=True), 1e-12)


def _key(url: str) -> str:
    return hashlib.sha256(url.encode()).hexdigest()[:20]


def attach(docs: list, settings: Settings, embedder: Embedder | None = None) -> bool:
    """Setzt `doc.emb` (normiert, float32) für alle Artikel aus erlaubten Quellen.

    Bereits gerechnete Vektoren liegen in `data/vectors.npz`. Online ist das Verzeichnis
    bei jedem Lauf leer; dann wird alles neu gerechnet. Gibt zurück, ob Vektoren da sind.
    """
    import numpy as np

    allowed = {s.id for s in settings.sources if s.llm_allowed}
    todo = [d for d in docs if d.item.source_id in allowed]
    if not todo:
        return False

    path = settings.data_dir / "vectors.npz"
    cache: dict[str, tuple[float, object]] = {}
    if path.exists():
        try:
            with np.load(path) as f:
                if str(f["model"]) == MODEL:
                    cache = {k: (t, v) for k, t, v in zip(f["keys"].tolist(), f["ts"].tolist(), f["vecs"])}
        except Exception as e:
            log.warning("Zwischenspeicher %s unlesbar (%s), rechne neu", path.name, e)

    missing = [d for d in todo if _key(d.item.url) not in cache]
    if missing:
        embedder = embedder or _fastembed(settings)
        if embedder is None:
            return False
        vecs = np.asarray(embedder([d.item.title for d in missing]), dtype=np.float32)
        vecs /= np.maximum(np.linalg.norm(vecs, axis=1, keepdims=True), 1e-12)
        for d, v in zip(missing, vecs):
            cache[_key(d.item.url)] = (d.item.ts.timestamp(), v.astype(np.float16))
        log.info("%d Überschriften eingebettet (%d aus dem Zwischenspeicher)", len(missing), len(todo) - len(missing))

    for d in todo:
        v = cache[_key(d.item.url)][1].astype(np.float32)
        d.emb = v / max(float(np.linalg.norm(v)), 1e-12)

    cutoff = (now() - timedelta(hours=settings.window_hours) - KEEP_EXTRA).timestamp()
    keep = [(k, t, v) for k, (t, v) in cache.items() if t >= cutoff]
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_name("vectors.tmp.npz")
    np.savez(tmp, model=np.array(MODEL), keys=np.array([k for k, _, _ in keep]),
             ts=np.array([t for _, t, _ in keep]), vecs=np.array([v for _, _, v in keep], dtype=np.float16))
    tmp.replace(path)
    return True
