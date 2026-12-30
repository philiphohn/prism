"""SQLite-Speicher für Artikel-Metadaten, Abrufzustand und robots.txt."""

from __future__ import annotations

import json
import sqlite3
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
from pathlib import Path

SCHEMA = """
CREATE TABLE IF NOT EXISTS items (
  url        TEXT PRIMARY KEY,
  source_id  TEXT NOT NULL,
  title      TEXT NOT NULL,
  published  TEXT,             -- Zeitstempel laut Medium (UTC, ISO 8601)
  first_seen TEXT NOT NULL,
  last_seen  TEXT NOT NULL,
  keywords   TEXT NOT NULL DEFAULT '[]',
  agency     TEXT,             -- Agenturkennung aus dem Feed, z. B. „dpa“
  via        TEXT NOT NULL     -- feed, sitemap oder beides
);
CREATE INDEX IF NOT EXISTS items_source ON items (source_id);

CREATE TABLE IF NOT EXISTS fetch_state (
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

CREATE TABLE IF NOT EXISTS robots (
  host       TEXT PRIMARY KEY,
  fetched_at TEXT NOT NULL,
  status     INTEGER NOT NULL,
  body       TEXT NOT NULL
);
"""


def now() -> datetime:
    return datetime.now(timezone.utc).replace(microsecond=0)


def iso(dt: datetime | None) -> str | None:
    if dt is None:
        return None
    return dt.astimezone(timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z")


def parse_iso(value: str | None) -> datetime | None:
    return datetime.fromisoformat(value) if value else None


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
    def __init__(self, path: Path):
        path.parent.mkdir(parents=True, exist_ok=True)
        self.db = sqlite3.connect(path)
        self.db.row_factory = sqlite3.Row
        self.db.execute("PRAGMA journal_mode=WAL")
        self.db.executescript(SCHEMA)

    def close(self) -> None:
        self.db.close()

    # ---------- Artikel ----------

    def upsert(self, items: list[Item], seen_at: datetime) -> int:
        """Speichert neue Einträge und aktualisiert bekannte. Gibt die Zahl neuer Einträge zurück."""
        new = 0
        with self.db:
            for it in items:
                row = self.db.execute("SELECT * FROM items WHERE url = ?", (it.url,)).fetchone()
                if row is None:
                    new += 1
                    self.db.execute(
                        "INSERT INTO items VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
                        (it.url, it.source_id, it.title, iso(it.published), iso(seen_at), iso(seen_at),
                         json.dumps(it.keywords, ensure_ascii=False), it.agency, it.via),
                    )
                    continue
                keywords = list(dict.fromkeys(json.loads(row["keywords"]) + it.keywords))
                via = ",".join(sorted(set(row["via"].split(",")) | {it.via}))
                self.db.execute(
                    """UPDATE items SET title = ?, published = COALESCE(published, ?), last_seen = ?,
                       keywords = ?, agency = COALESCE(agency, ?), via = ? WHERE url = ?""",
                    (it.title, iso(it.published), iso(seen_at), json.dumps(keywords, ensure_ascii=False),
                     it.agency, via, it.url),
                )
        return new

    def items_since(self, since: datetime) -> list[Item]:
        rows = self.db.execute(
            "SELECT * FROM items WHERE COALESCE(MIN(published, first_seen), first_seen) >= ?",
            (iso(since),),
        ).fetchall()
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
        with self.db:
            n = self.db.execute("DELETE FROM items WHERE last_seen < ?", (cutoff,)).rowcount
            # Einträge entfernter Quellen sofort löschen
            marks = ",".join("?" * len(known_sources))
            n += self.db.execute(f"DELETE FROM items WHERE source_id NOT IN ({marks})", tuple(known_sources)).rowcount
            self.db.execute(f"DELETE FROM fetch_state WHERE source_id NOT IN ({marks})", tuple(known_sources))
        return n

    def counts_by_source(self, since: datetime) -> dict[str, int]:
        rows = self.db.execute(
            "SELECT source_id, COUNT(*) n FROM items WHERE COALESCE(MIN(published, first_seen), first_seen) >= ? "
            "GROUP BY source_id",
            (iso(since),),
        ).fetchall()
        return {r["source_id"]: r["n"] for r in rows}

    # ---------- Abrufzustand ----------

    def state(self, url: str) -> sqlite3.Row | None:
        return self.db.execute("SELECT * FROM fetch_state WHERE url = ?", (url,)).fetchone()

    def states(self) -> list[sqlite3.Row]:
        return self.db.execute("SELECT * FROM fetch_state ORDER BY source_id, kind, url").fetchall()

    def save_state(self, url: str, **fields) -> None:
        with self.db:
            self.db.execute(
                "INSERT INTO fetch_state (url, source_id, kind) VALUES (?, ?, ?) ON CONFLICT(url) DO NOTHING",
                (url, fields.pop("source_id"), fields.pop("kind")),
            )
            if fields:
                sets = ", ".join(f"{k} = ?" for k in fields)
                self.db.execute(f"UPDATE fetch_state SET {sets} WHERE url = ?", (*fields.values(), url))

    # ---------- robots.txt ----------

    def robots(self, host: str) -> sqlite3.Row | None:
        return self.db.execute("SELECT * FROM robots WHERE host = ?", (host,)).fetchone()

    def save_robots(self, host: str, status: int, body: str) -> None:
        with self.db:
            self.db.execute(
                "INSERT OR REPLACE INTO robots VALUES (?, ?, ?, ?)", (host, iso(now()), status, body)
            )
