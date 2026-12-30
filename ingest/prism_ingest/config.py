"""Konfiguration: Quellen aus sources.toml (Kerngruppe) und sources-test.toml (Testgruppe)."""

from __future__ import annotations

import os
import re
import tomllib
from dataclasses import dataclass, field
from pathlib import Path

from .text import register_source_names

INGEST_DIR = Path(__file__).resolve().parent.parent
# Die echte Quellenauswahl ist (noch) nicht versioniert; Vorlage: sources.example.toml
SOURCE_FILES = [INGEST_DIR / "sources.toml", INGEST_DIR / "sources-test.toml"]
EXAMPLE_FILE = INGEST_DIR / "sources.example.toml"


@dataclass(frozen=True)
class Source:
    id: str
    name: str
    group: str  # "kern" zählt zur Medienabdeckung, "test" nur zum Erproben
    kind: str
    spectrum: str
    owner: str
    feeds: tuple[str, ...]
    sitemaps: tuple[str, ...] = ()
    exclude_paths: tuple[str, ...] = ()
    # (Muster, Ersatz) für Artikel, die unter mehreren URLs erscheinen
    canonical: tuple[str, str] | None = None
    llm_allowed: bool = True
    note: str = ""


@dataclass(frozen=True)
class Settings:
    user_agent: str
    feed_interval_minutes: int
    sitemap_interval_minutes: int
    window_hours: int
    retention_days: int
    data_dir: Path
    # PostgreSQL (z. B. Supabase) statt der lokalen SQLite-Datei
    database_url: str | None = None
    sources: tuple[Source, ...] = field(default_factory=tuple)

    @property
    def db_path(self) -> Path:
        return self.data_dir / "prism.sqlite3"

    @property
    def radar_path(self) -> Path:
        return self.data_dir / "radar.json"

    def source(self, source_id: str) -> Source:
        return next(s for s in self.sources if s.id == source_id)


def _source(raw: dict, origin: Path) -> Source:
    sid = raw["id"]
    if not re.fullmatch(r"[a-z0-9-]+", sid):
        raise ValueError(f"{origin.name}: ungültige id {sid!r}")
    return Source(
        id=sid,
        name=raw["name"],
        group=raw.get("group", "test"),
        kind=raw.get("kind", ""),
        spectrum=raw.get("spectrum", "unbekannt"),
        owner=raw.get("owner", ""),
        feeds=tuple(raw.get("feeds", [])),
        sitemaps=tuple(raw.get("sitemaps", [])),
        exclude_paths=tuple(raw.get("exclude_paths", [])),
        canonical=tuple(raw["canonical"]) if raw.get("canonical") else None,
        llm_allowed=raw.get("llm_allowed", True),
        note=raw.get("note", ""),
    )


def load(include_test: bool = True) -> Settings:
    if not SOURCE_FILES[0].exists():
        raise SystemExit(
            f"{SOURCE_FILES[0].name} fehlt. Vorlage kopieren und Quellen eintragen:\n"
            f"  cp {EXAMPLE_FILE} {SOURCE_FILES[0]}"
        )
    with SOURCE_FILES[0].open("rb") as f:
        main = tomllib.load(f)
    s = main.get("settings", {})

    sources: list[Source] = [_source(r, SOURCE_FILES[0]) for r in main.get("source", [])]
    if include_test and SOURCE_FILES[1].exists():
        with SOURCE_FILES[1].open("rb") as f:
            sources += [_source(r, SOURCE_FILES[1]) for r in tomllib.load(f).get("source", [])]

    ids = [x.id for x in sources]
    dupes = {i for i in ids if ids.count(i) > 1}
    if dupes:
        raise ValueError(f"Doppelte Quellen-IDs: {', '.join(sorted(dupes))}")

    register_source_names([x.name for x in sources] + [x.id for x in sources])

    user_agent = s.get("user_agent", "PRISM-Bot/0.1")
    contact = os.environ.get("PRISM_BOT_CONTACT")
    if contact:
        # z. B. „; mailto:…“ ergänzen, damit Verlage uns erreichen können
        user_agent = user_agent.rstrip(")") + f"; {contact})"

    return Settings(
        user_agent=user_agent,
        feed_interval_minutes=s.get("feed_interval_minutes", 10),
        sitemap_interval_minutes=s.get("sitemap_interval_minutes", 30),
        window_hours=s.get("window_hours", 48),
        retention_days=s.get("retention_days", 14),
        data_dir=Path(os.environ.get("PRISM_DATA_DIR", INGEST_DIR / "data")),
        database_url=os.environ.get("PRISM_DATABASE_URL") or None,
        sources=tuple(sources),
    )
