"""Feeds und Google-News-Sitemaps in Artikel-Metadaten übersetzen.

Übernommen werden nur Überschrift, URL, Zeitstempel, Schlagworte und eine
Agenturkennung. Teaser, Autorennamen und Bilder werden verworfen.
"""

from __future__ import annotations

import calendar
from fnmatch import fnmatchcase
import re
import xml.etree.ElementTree as ET
from datetime import datetime, timedelta, timezone
from urllib.parse import urlsplit

import feedparser

from .config import Source
from .store import Item, now
from .text import AGENCY, AGENCY_PATH, clean_keyword, normalize_url

NS = {
    "sm": "http://www.sitemaps.org/schemas/sitemap/0.9",
    "news": "http://www.google.com/schemas/sitemap-news/0.9",
}


def _clean_title(title: str) -> str:
    return re.sub(r"\s+", " ", title).strip()


def _plausible(dt: datetime | None) -> datetime | None:
    # Manche Sitemaps enthalten Termine in der Zukunft; dann zählt der erste Abruf
    if dt is None or dt > now() + timedelta(hours=1):
        return None
    return dt


def _keep(url: str, source: Source) -> bool:
    parts = urlsplit(url)
    if parts.scheme not in ("http", "https"):
        return False
    # Präfix („/regionales/“) oder Muster mit * („*/dpa-*“)
    return not any(fnmatchcase(parts.path, p) if "*" in p else parts.path.startswith(p) for p in source.exclude_paths)


def _keywords(values: list[str]) -> list[str]:
    seen = []
    for v in values:
        for part in v.split(","):
            kw = clean_keyword(part)
            if kw and kw not in seen:
                seen.append(kw)
    return seen


def parse_feed(body: bytes, source: Source) -> list[Item]:
    parsed = feedparser.parse(body)
    items = []
    for e in parsed.entries:
        link, title = e.get("link"), e.get("title")
        if not link or not title:
            continue
        url = normalize_url(link, source.canonical)
        if not _keep(url, source):
            continue
        t = e.get("published_parsed") or e.get("updated_parsed")
        published = datetime.fromtimestamp(calendar.timegm(t), timezone.utc) if t else None
        tags = [x.get("term", "") for x in e.get("tags", []) if x.get("term")]
        if e.get("media_keywords"):
            tags.append(e["media_keywords"])
        # Agenturkennung nur aus Quellenfeldern; Autorennamen werden nicht gespeichert
        hint = " ".join(str(e.get(k, "")) for k in ("dc_source", "source", "author"))
        m = AGENCY.search(hint) or AGENCY_PATH.search(url)
        items.append(Item(
            url=url, source_id=source.id, title=_clean_title(title), published=_plausible(published),
            keywords=_keywords(tags), agency=m.group(1).lower() if m else None, via="feed",
        ))
    return items


def _date(value: str | None) -> datetime | None:
    if not value:
        return None
    try:
        dt = datetime.fromisoformat(value.strip())
    except ValueError:
        return None
    return dt if dt.tzinfo else dt.replace(tzinfo=timezone.utc)


class SitemapIndex(Exception):
    """Statt einer News-Sitemap kam ein Index mit Verweisen auf Teil-Sitemaps."""

    def __init__(self, children: list[str]):
        super().__init__(f"Sitemap-Index mit {len(children)} Teil-Sitemaps")
        self.children = children


def parse_sitemap(body: bytes, source: Source) -> list[Item]:
    root = ET.fromstring(body)
    if root.tag == f"{{{NS['sm']}}}sitemapindex":
        raise SitemapIndex([loc for n in root.findall("sm:sitemap", NS) if (loc := n.findtext("sm:loc", "", NS).strip())])
    if root.tag != f"{{{NS['sm']}}}urlset":
        raise ValueError(f"keine News-Sitemap (Wurzelelement {root.tag})")
    items = []
    for node in root.findall("sm:url", NS):
        loc = node.findtext("sm:loc", "", NS).strip()
        title = node.findtext("news:news/news:title", "", NS)
        if not loc or not title:
            continue
        url = normalize_url(loc, source.canonical)
        if not _keep(url, source):
            continue
        items.append(Item(
            url=url, source_id=source.id, title=_clean_title(title),
            published=_plausible(_date(node.findtext("news:news/news:publication_date", None, NS))),
            keywords=_keywords([node.findtext("news:news/news:keywords", "", NS)]),
            agency=m.group(1).lower() if (m := AGENCY_PATH.search(url)) else None, via="sitemap",
        ))
    return items
