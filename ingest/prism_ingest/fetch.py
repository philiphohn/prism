"""Höflicher Abruf: robots.txt, bedingte Requests, Ratenbegrenzung und Backoff."""

from __future__ import annotations

import hashlib
import logging
import random
import time
import urllib.error
import urllib.request
import xml.etree.ElementTree as ET
import zlib
from dataclasses import dataclass
from datetime import datetime, timedelta
from email.utils import parsedate_to_datetime
from urllib.parse import urlsplit

from protego import Protego

from .config import Settings, Source
from .parse import SitemapIndex, parse_feed, parse_sitemap
from .store import Store, iso, now, parse_iso

log = logging.getLogger("prism_ingest")

MAX_BYTES = 10 * 1024 * 1024
TIMEOUT = 20
MIN_HOST_GAP = 2.0  # Sekunden zwischen zwei Requests an denselben Host
ROBOTS_TTL = timedelta(hours=24)
MAX_BACKOFF = timedelta(hours=6)
MAX_CHILD_SITEMAPS = 3  # aus einem Sitemap-Index nur die ersten (aktuellen) Teil-Sitemaps


@dataclass
class Response:
    status: int  # 0 = Netzwerkfehler
    body: bytes = b""
    etag: str | None = None
    last_modified: str | None = None
    retry_after: str | None = None
    error: str | None = None


@dataclass
class Target:
    source: Source
    url: str
    kind: str  # feed | sitemap

    def interval(self, settings: Settings) -> timedelta:
        minutes = settings.sitemap_interval_minutes if self.kind == "sitemap" else settings.feed_interval_minutes
        return timedelta(minutes=minutes)


def targets(settings: Settings, only: set[str] | None = None) -> list[Target]:
    out = []
    for s in settings.sources:
        if only and s.id not in only:
            continue
        out += [Target(s, u, "feed") for u in s.feeds]
        out += [Target(s, u, "sitemap") for u in s.sitemaps]
    return out


def _decompress(body: bytes, encoding: str) -> bytes:
    if encoding.lower() != "gzip":
        return body
    d = zlib.decompressobj(16 + zlib.MAX_WBITS)
    out = d.decompress(body, MAX_BYTES + 1)
    if len(out) > MAX_BYTES:
        raise ValueError("Antwort zu groß")
    return out


def _retry_after(value: str | None) -> timedelta | None:
    if not value:
        return None
    if value.strip().isdigit():
        return timedelta(seconds=int(value))
    try:
        return parsedate_to_datetime(value) - now()
    except (TypeError, ValueError):
        return None


class Robots:
    """robots.txt nach RFC 9309 (Protego: Platzhalter, längste Regel gewinnt, Allow vor Disallow).

    Strenger als die RFC: Bei 401, 403 und 429 rufen wir nichts ab, weil der Server
    Bots offenbar abweist. Andere 4xx (meist 404) bedeuten: keine Einschränkungen.
    Bei 5xx oder Netzfehlern wird nichts abgerufen.
    """

    def __init__(self, status: int, body: str):
        self.status = status
        self.parser = Protego.parse(body) if status == 200 else None
        self.allow_all = status != 200 and 400 <= status < 500 and status not in (401, 403, 429)

    def can_fetch(self, agent: str, url: str) -> bool:
        if self.parser is None:
            return self.allow_all
        return self.parser.can_fetch(url, agent)

    def crawl_delay(self, agent: str) -> float:
        return float(self.parser.crawl_delay(agent) or 0) if self.parser else 0.0


class Fetcher:
    def __init__(self, store: Store, settings: Settings):
        self.store = store
        self.settings = settings
        self.robot_token = settings.user_agent.split("/")[0]
        self._robots: dict[str, Robots] = {}
        self._last_hit: dict[str, float] = {}

    # ---------- HTTP ----------

    def _wait_for(self, host: str, delay: float) -> None:
        gap = max(MIN_HOST_GAP, delay)
        wait = self._last_hit.get(host, 0) + gap - time.monotonic()
        if wait > 0:
            time.sleep(wait)
        self._last_hit[host] = time.monotonic()

    def get(self, url: str, etag: str | None = None, last_modified: str | None = None) -> Response:
        headers = {
            "User-Agent": self.settings.user_agent,
            "Accept": "application/rss+xml, application/atom+xml, application/xml;q=0.9, text/xml;q=0.8, */*;q=0.5",
            "Accept-Encoding": "gzip",
        }
        if etag:
            headers["If-None-Match"] = etag
        if last_modified:
            headers["If-Modified-Since"] = last_modified
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=headers), timeout=TIMEOUT) as r:
                raw = r.read(MAX_BYTES + 1)
                if len(raw) > MAX_BYTES:
                    return Response(r.status, error="Antwort zu groß")
                return Response(
                    r.status, _decompress(raw, r.headers.get("Content-Encoding", "")),
                    r.headers.get("ETag"), r.headers.get("Last-Modified"),
                )
        except urllib.error.HTTPError as e:
            if e.code == 304:
                return Response(304, etag=e.headers.get("ETag"), last_modified=e.headers.get("Last-Modified"))
            return Response(e.code, retry_after=e.headers.get("Retry-After"), error=f"HTTP {e.code}")
        except (urllib.error.URLError, TimeoutError, OSError, ValueError) as e:
            return Response(0, error=str(getattr(e, "reason", e)))

    # ---------- robots.txt (RFC 9309) ----------

    def robots(self, host: str) -> Robots:
        if host in self._robots:
            return self._robots[host]
        row = self.store.robots(host)
        if row is None or now() - parse_iso(row["fetched_at"]) > ROBOTS_TTL:
            self._wait_for(host, 0)
            r = self.get(f"https://{host}/robots.txt")
            body = r.body.decode("utf-8", "replace") if r.status == 200 else ""
            status = r.status
            if status == 200 or 400 <= status < 500:
                # Server- und Netzfehler nicht speichern, damit der nächste Durchlauf erneut prüft
                self.store.save_robots(host, status, body)
        else:
            status, body = row["status"], row["body"]
        self._robots[host] = Robots(status, body)
        return self._robots[host]

    # ---------- Abruf eines Feeds oder einer Sitemap ----------

    def due(self, target: Target, force: bool = False) -> bool:
        st = self.store.state(target.url)
        return force or st is None or st["next_fetch"] is None or parse_iso(st["next_fetch"]) <= now()

    def fetch(self, target: Target) -> int:
        """Ruft ein Ziel ab und speichert neue Einträge. Gibt die Zahl neuer Einträge zurück."""
        t, settings = target, self.settings
        host = urlsplit(t.url).netloc
        base = {"source_id": t.source.id, "kind": t.kind}
        st = self.store.state(t.url)
        started = now()

        rp = self.robots(host)
        if not rp.can_fetch(self.robot_token, t.url):
            if rp.status == 200:
                error, retry = "robots.txt verbietet den Abruf", ROBOTS_TTL
            elif 400 <= rp.status < 500:  # 401, 403, 429: der Server weist Bots ab
                error, retry = f"robots.txt: HTTP {rp.status}", ROBOTS_TTL
            else:  # Server- oder Netzfehler, vielleicht nur kurz
                error = f"robots.txt nicht erreichbar ({f'HTTP {rp.status}' if rp.status else 'Verbindungsfehler'})"
                retry = timedelta(hours=1)
            log.warning("%s: %s, %s", t.source.id, error, t.url)
            self.store.save_state(t.url, **base, last_fetch=iso(started), last_status=-1,
                                  last_error=error, next_fetch=iso(started + retry))
            return 0

        self._wait_for(host, rp.crawl_delay(self.robot_token))
        r = self.get(t.url, st["etag"] if st else None, st["last_modified"] if st else None)
        failures = st["failures"] if st else 0
        jitter = random.uniform(0.8, 1.2)

        if r.status == 304:
            self.store.save_state(t.url, **base, last_fetch=iso(started), last_status=304, last_error=None,
                                  failures=0, next_fetch=iso(started + t.interval(settings) * jitter), last_new=0)
            return 0

        if r.status != 200 or r.error:
            failures += 1
            backoff = min(t.interval(settings) * (2 ** failures), MAX_BACKOFF)
            retry = _retry_after(r.retry_after)
            if retry and retry > backoff:
                backoff = min(retry, MAX_BACKOFF * 4)
            log.warning("%s: %s (%s), nächster Versuch in %s", t.source.id, t.url, r.error, backoff)
            self.store.save_state(t.url, **base, last_fetch=iso(started), last_status=r.status,
                                  last_error=r.error, failures=failures, next_fetch=iso(started + backoff))
            return 0

        body_hash = hashlib.sha256(r.body).hexdigest()
        next_fetch = iso(started + t.interval(settings) * jitter)
        if st and st["body_hash"] == body_hash:
            # Server ohne ETag, Inhalt aber unverändert
            self.store.save_state(t.url, **base, last_fetch=iso(started), last_status=200, last_error=None,
                                  failures=0, next_fetch=next_fetch, last_new=0)
            return 0

        try:
            if t.kind == "feed":
                items = parse_feed(r.body, t.source)
            else:
                try:
                    items = parse_sitemap(r.body, t.source)
                except SitemapIndex as index:
                    items = self._child_sitemaps(t, index.children[:MAX_CHILD_SITEMAPS])
        except Exception as e:  # defekte Feeds dürfen den Lauf nicht abbrechen
            log.warning("%s: %s nicht lesbar: %s", t.source.id, t.url, e)
            self.store.save_state(t.url, **base, last_fetch=iso(started), last_status=200,
                                  last_error=f"nicht lesbar: {e}", failures=failures + 1,
                                  next_fetch=next_fetch)
            return 0

        new = self.store.upsert(items, started)
        self.store.save_state(t.url, **base, etag=r.etag, last_modified=r.last_modified, body_hash=body_hash,
                              last_fetch=iso(started), last_status=200, last_error=None, failures=0,
                              next_fetch=next_fetch, last_items=len(items), last_new=new)
        log.info("%s: %s → %d Einträge, %d neu", t.source.id, t.kind, len(items), new)
        return new


    def _child_sitemaps(self, t: Target, urls: list[str]) -> list:
        items = []
        for url in urls:
            host = urlsplit(url).netloc
            rp = self.robots(host)
            if not rp.can_fetch(self.robot_token, url):
                continue
            self._wait_for(host, rp.crawl_delay(self.robot_token))
            r = self.get(url)
            if r.status == 200 and not r.error:
                try:
                    items += parse_sitemap(r.body, t.source)
                except (SitemapIndex, ET.ParseError, ValueError) as e:  # keine weitere Verschachtelung
                    log.warning("%s: Teil-Sitemap %s übersprungen: %s", t.source.id, url, e)
        return items


def poll(store: Store, settings: Settings, force: bool = False, only: set[str] | None = None) -> int:
    """Ruft alle fälligen Ziele ab. Gibt die Zahl neuer Einträge zurück."""
    fetcher = Fetcher(store, settings)
    due = [t for t in targets(settings, only) if fetcher.due(t, force)]
    random.shuffle(due)  # Last gleichmäßig auf die Hosts verteilen
    return sum(fetcher.fetch(t) for t in due)


def next_due(store: Store, settings: Settings) -> datetime | None:
    times = []
    for t in targets(settings):
        st = store.state(t.url)
        times.append(parse_iso(st["next_fetch"]) if st and st["next_fetch"] else now())
    return min(times) if times else None
