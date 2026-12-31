"""Speicher für Artikel-Metadaten, Abrufzustand, robots.txt und das exportierte Radar.

Lokal ist das eine SQLite-Datei (ingest/data/prism.sqlite3). Ist PRISM_DATABASE_URL
gesetzt, wird PostgreSQL verwendet, z. B. Supabase. Die Website auf Vercel liest das
Radar dann direkt aus der Tabelle prism_radar.
"""

from __future__ import annotations

import json
import sqlite3
from contextlib import contextmanager
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
from pathlib import Path

TABLES = ("prism_items", "prism_fetch_state", "prism_robots", "prism_radar", "prism_lookup", "prism_drafts")

# Zeitstempel als ISO-8601-Text (UTC), damit SQLite und PostgreSQL gleich vergleichen
SCHEMA = """
CREATE TABLE IF NOT EXISTS prism_items (
  url        TEXT PRIMARY KEY,
  source_id  TEXT NOT NULL,
  title      TEXT NOT NULL,
  published  TEXT,             -- Zeitstempel laut Medium
  first_seen TEXT NOT NULL,
  last_seen  TEXT NOT NULL,
  keywords   TEXT NOT NULL DEFAULT '[]',
  agency     TEXT,             -- Agenturkennung aus dem Feed, z. B. „dpa“
  via        TEXT NOT NULL     -- feed, sitemap oder beides
);
CREATE INDEX IF NOT EXISTS prism_items_source ON prism_items (source_id);

CREATE TABLE IF NOT EXISTS prism_fetch_state (
  url           TEXT PRIMARY KEY,
  source_id     TEXT NOT NULL,
  kind          TEXT NOT NULL, -- feed | sitemap
  etag          TEXT,
  last_modified TEXT,
  body_hash     TEXT,
  last_fetch    TEXT,
  last_status   INTEGER,
  last_error    TEXT,
  failures      INTEGER NOT NULL DEFAULT 0,
  next_fetch    TEXT,
  last_items    INTEGER,
  last_new      INTEGER
);

CREATE TABLE IF NOT EXISTS prism_robots (
  host       TEXT PRIMARY KEY,
  fetched_at TEXT NOT NULL,
  status     INTEGER NOT NULL,
  body       TEXT NOT NULL
);

-- Letzter Export für die Website (eine Zeile, JSON)
CREATE TABLE IF NOT EXISTS prism_radar (
  id           INTEGER PRIMARY KEY,
  generated_at TEXT NOT NULL,
  data         TEXT NOT NULL
);

-- Zwischenspeicher für Anfragen an Wikidata, OpenAlex und Bundestag-DIP (Ebene 2)
CREATE TABLE IF NOT EXISTS prism_lookup (
  key        TEXT PRIMARY KEY,
  fetched_at TEXT NOT NULL,
  data       TEXT NOT NULL
);

-- Entwürfe für Wissenskarten (Ebene 3), ungeprüft, je Thema der neueste
CREATE TABLE IF NOT EXISTS prism_drafts (
  topic_id     TEXT PRIMARY KEY,
  generated_at TEXT NOT NULL,
  model        TEXT NOT NULL,
  claims       INTEGER NOT NULL,
  articles     TEXT NOT NULL,  -- Kurzschlüssel der Artikel, um das Thema wiederzufinden
  data         TEXT NOT NULL
)
"""

# Maßgeblicher Zeitpunkt: früherer Wert aus Veröffentlichung und erstem Abruf
TS = "CASE WHEN published IS NOT NULL AND published < first_seen THEN published ELSE first_seen END"


def now() -> datetime:
    return datetime.now(timezone.utc).replace(microsecond=0)


def iso(dt: datetime | None) -> str | None:
    if dt is None:
        return None
    return dt.astimezone(timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z")


def parse_iso(value: str | None) -> datetime | None:
    return datetime.fromisoformat(value) if value else None


def _chunks(values: list, size: int = 500):
    for i in range(0, len(values), size):
        yield values[i:i + size]


@dataclass
class Item:
    url: str
    source_id: str
    title: str
    published: datetime | None
    keywords: list[str]
    agency: str | None
    via: str
    first_seen: datetime | None = None
    last_seen: datetime | None = None

    @property
    def ts(self) -> datetime:
        """Maßgeblicher Zeitpunkt: früherer Wert aus Veröffentlichung und erstem Abruf."""
        assert self.first_seen
        return min(self.published, self.first_seen) if self.published else self.first_seen


class Store:
    def __init__(self, path: Path, database_url: str | None = None):
        self.pg = bool(database_url)
        if self.pg:
            import psycopg
            from psycopg.rows import dict_row

            # prepare_threshold=None: Prepared Statements vertragen sich nicht mit dem
            # Transaction Pooler von Supabase (Port 6543)
            self.db = psycopg.connect(database_url, autocommit=True, row_factory=dict_row,
                                      prepare_threshold=None, connect_timeout=20)
        else:
            path.parent.mkdir(parents=True, exist_ok=True)
            self.db = sqlite3.connect(path)
            self.db.row_factory = sqlite3.Row
            self.db.execute("PRAGMA journal_mode=WAL")
        with self.tx():
            for stmt in SCHEMA.split(";"):
                if stmt.strip():
                    self._x(stmt)
            if self.pg:
                # Supabase stellt das Schema public per API bereit. Ohne Policies sperrt RLS
                # diesen Zugang; unsere direkte Verbindung als Tabellenbesitzer ist nicht betroffen.
                for t in TABLES:
                    self._x(f"ALTER TABLE {t} ENABLE ROW LEVEL SECURITY")

    def close(self) -> None:
        self.db.close()

    @contextmanager
    def tx(self):
        if self.pg:
            with self.db.transaction():
                yield
        else:
            with self.db:
                yield

    def _x(self, sql: str, params: tuple | list = ()):
        return self.db.execute(sql.replace("?", "%s") if self.pg else sql, params)

    def _many(self, sql: str, rows: list[tuple]) -> None:
        if not rows:
            return
        if self.pg:
            with self.db.cursor() as cur:
                cur.executemany(sql.replace("?", "%s"), rows)
        else:
            self.db.executemany(sql, rows)

    # ---------- Artikel ----------

    def upsert(self, items: list[Item], seen_at: datetime) -> int:
        """Speichert neue Einträge und aktualisiert bekannte. Gibt die Zahl neuer Einträge zurück.

        Arbeitet in Stapeln, damit auch eine entfernte Datenbank nur wenige Roundtrips braucht.
        """
        batch: dict[str, Item] = {}
        for it in items:
            batch.setdefault(it.url, it)
        existing = {}
        for chunk in _chunks(list(batch)):
            marks = ",".join("?" * len(chunk))
            for r in self._x(f"SELECT url, keywords, via FROM prism_items WHERE url IN ({marks})", chunk).fetchall():
                existing[r["url"]] = r

        seen, inserts, updates = iso(seen_at), [], []
        for url, it in batch.items():
            row = existing.get(url)
            if row is None:
                inserts.append((url, it.source_id, it.title, iso(it.published), seen, seen,
                                json.dumps(it.keywords, ensure_ascii=False), it.agency, it.via))
                continue
            keywords = list(dict.fromkeys(json.loads(row["keywords"]) + it.keywords))
            via = ",".join(sorted(set(row["via"].split(",")) | {it.via}))
            updates.append((it.title, iso(it.published), seen, json.dumps(keywords, ensure_ascii=False),
                            it.agency, via, url))
        with self.tx():
            self._many(
                "INSERT INTO prism_items (url, source_id, title, published, first_seen, last_seen, keywords, agency, via) "
                "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT (url) DO NOTHING",
                inserts,
            )
            self._many(
                "UPDATE prism_items SET title = ?, published = COALESCE(published, ?), last_seen = ?, "
                "keywords = ?, agency = COALESCE(agency, ?), via = ? WHERE url = ?",
                updates,
            )
        return len(inserts)

    def items_since(self, since: datetime) -> list[Item]:
        rows = self._x(f"SELECT * FROM prism_items WHERE {TS} >= ?", (iso(since),)).fetchall()
        return [
            Item(
                url=r["url"], source_id=r["source_id"], title=r["title"],
                published=parse_iso(r["published"]), keywords=json.loads(r["keywords"]),
                agency=r["agency"], via=r["via"],
                first_seen=parse_iso(r["first_seen"]), last_seen=parse_iso(r["last_seen"]),
            )
            for r in rows
        ]

    def prune(self, retention_days: int, known_sources: set[str]) -> int:
        cutoff = iso(now() - timedelta(days=retention_days))
        marks = ",".join("?" * len(known_sources))
        known = tuple(sorted(known_sources))
        with self.tx():
            n = self._x("DELETE FROM prism_items WHERE last_seen < ?", (cutoff,)).rowcount
            # Einträge entfernter Quellen sofort löschen
            n += self._x(f"DELETE FROM prism_items WHERE source_id NOT IN ({marks})", known).rowcount
            self._x(f"DELETE FROM prism_fetch_state WHERE source_id NOT IN ({marks})", known)
            self._x("DELETE FROM prism_lookup WHERE fetched_at < ?", (iso(now() - timedelta(days=30)),))
            self._x("DELETE FROM prism_drafts WHERE generated_at < ?", (cutoff,))
        return n

    def counts_by_source(self, since: datetime) -> dict[str, int]:
        rows = self._x(
            f"SELECT source_id, COUNT(*) AS n FROM prism_items WHERE {TS} >= ? GROUP BY source_id", (iso(since),)
        ).fetchall()
        return {r["source_id"]: r["n"] for r in rows}

    # ---------- Abrufzustand ----------

    def state(self, url: str):
        return self._x("SELECT * FROM prism_fetch_state WHERE url = ?", (url,)).fetchone()

    def states(self) -> list:
        return self._x("SELECT * FROM prism_fetch_state ORDER BY source_id, kind, url").fetchall()

    def save_state(self, url: str, **fields) -> None:
        with self.tx():
            self._x(
                "INSERT INTO prism_fetch_state (url, source_id, kind) VALUES (?, ?, ?) ON CONFLICT (url) DO NOTHING",
                (url, fields.pop("source_id"), fields.pop("kind")),
            )
            if fields:
                sets = ", ".join(f"{k} = ?" for k in fields)
                self._x(f"UPDATE prism_fetch_state SET {sets} WHERE url = ?", (*fields.values(), url))

    # ---------- robots.txt ----------

    def robots(self, host: str):
        return self._x("SELECT * FROM prism_robots WHERE host = ?", (host,)).fetchone()

    def save_robots(self, host: str, status: int, body: str) -> None:
        with self.tx():
            self._x(
                "INSERT INTO prism_robots (host, fetched_at, status, body) VALUES (?, ?, ?, ?) "
                "ON CONFLICT (host) DO UPDATE SET fetched_at = excluded.fetched_at, status = excluded.status, "
                "body = excluded.body",
                (host, iso(now()), status, body),
            )

    # ---------- Zwischenspeicher für Ebene 2 ----------

    def lookup(self, key: str) -> tuple[datetime, str] | None:
        row = self._x("SELECT fetched_at, data FROM prism_lookup WHERE key = ?", (key,)).fetchone()
        return (parse_iso(row["fetched_at"]), row["data"]) if row else None

    def save_lookup(self, key: str, data: str) -> None:
        with self.tx():
            self._x(
                "INSERT INTO prism_lookup (key, fetched_at, data) VALUES (?, ?, ?) "
                "ON CONFLICT (key) DO UPDATE SET fetched_at = excluded.fetched_at, data = excluded.data",
                (key, iso(now()), data),
            )

    # ---------- Entwürfe (Ebene 3) ----------

    def save_draft(self, topic_id: str, generated_at: str, model: str, claims: int, articles: list[str],
                   data: str) -> None:
        with self.tx():
            self._x(
                "INSERT INTO prism_drafts (topic_id, generated_at, model, claims, articles, data) VALUES (?, ?, ?, ?, ?, ?) "
                "ON CONFLICT (topic_id) DO UPDATE SET generated_at = excluded.generated_at, model = excluded.model, "
                "claims = excluded.claims, articles = excluded.articles, data = excluded.data",
                (topic_id, generated_at, model, claims, json.dumps(articles), data),
            )

    def draft_index(self) -> dict[str, dict]:
        """Kurzinfo je Entwurf samt Artikelschlüsseln, ohne den Inhalt zu laden."""
        rows = self._x("SELECT topic_id, generated_at, model, claims, articles FROM prism_drafts").fetchall()
        return {r["topic_id"]: {"generatedAt": r["generated_at"], "model": r["model"], "claims": r["claims"],
                                "articles": set(json.loads(r["articles"]))} for r in rows}

    # ---------- Export ----------

    def radar(self) -> dict | None:
        row = self._x("SELECT data FROM prism_radar WHERE id = 1").fetchone()
        return json.loads(row["data"]) if row else None

    def radar_generated_at(self) -> datetime | None:
        row = self._x("SELECT generated_at FROM prism_radar WHERE id = 1").fetchone()
        return parse_iso(row["generated_at"]) if row else None

    def save_radar(self, generated_at: str, data: str) -> None:
        with self.tx():
            self._x(
                "INSERT INTO prism_radar (id, generated_at, data) VALUES (1, ?, ?) "
                "ON CONFLICT (id) DO UPDATE SET generated_at = excluded.generated_at, data = excluded.data",
                (generated_at, data),
            )
