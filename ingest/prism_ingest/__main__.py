"""Kommandozeile: python -m prism_ingest {poll,run,export,show,status}"""

from __future__ import annotations

import argparse
import logging
import signal
import sys
import time

from . import config, export, fetch
from .store import Store, now

log = logging.getLogger("prism_ingest")


def _poll(store: Store, settings: config.Settings, force: bool, only: set[str] | None) -> int:
    removed = store.prune(settings.retention_days, {s.id for s in settings.sources})
    if removed:
        log.info("%d alte Einträge gelöscht", removed)
    return fetch.poll(store, settings, force=force, only=only)


def cmd_poll(store, settings, args) -> None:
    new = _poll(store, settings, args.force, set(args.only.split(",")) if args.only else None)
    data = export.write(store, settings, not args.no_knowledge)
    target = "Datenbank" if store.pg else settings.radar_path
    log.info("%d neue Einträge · %d Themen mit mindestens zwei Medien → %s", new, len(data["topics"]), target)
    if args.public_log:
        # Öffentliche Logs (GitHub Actions): nur Zahlen, keine Namen oder URLs der Quellen
        errors = sum(1 for st in store.states() if st["last_error"])
        print(f"Abruf abgeschlossen: {new} neue Einträge, {len(data['topics'])} Themen, "
              f"{errors} von {len(store.states())} Feeds mit Fehler")


def cmd_run(store, settings, args) -> None:
    stop = False

    def handle(*_):
        nonlocal stop
        stop = True
        log.info("Beende nach dem aktuellen Abruf …")

    signal.signal(signal.SIGINT, handle)
    signal.signal(signal.SIGTERM, handle)
    log.info("Dauerbetrieb: Feeds alle %d min, Sitemaps alle %d min", settings.feed_interval_minutes, settings.sitemap_interval_minutes)
    exported = False
    while not stop:
        new = _poll(store, settings, False, None)
        if new or not exported:
            data = export.write(store, settings, not args.no_knowledge)
            exported = True
            log.info("%d neu · %d Themen exportiert", new, len(data["topics"]))
        due = fetch.next_due(store, settings)
        wait = max(10.0, (due - now()).total_seconds()) if due else 60.0
        for _ in range(int(min(wait, 600))):
            if stop:
                break
            time.sleep(1)


def cmd_export(store, settings, args) -> None:
    data = export.write(store, settings, not args.no_knowledge)
    log.info("%d Themen exportiert → %s", len(data["topics"]), settings.radar_path)


def cmd_show(store, settings, args) -> None:
    """Zeigt die erkannten Themen mit Überschriften, nur lokal zur Kontrolle der Bündelung."""
    names = {s.id: s.name for s in settings.sources}
    groups = {s.id: s.group for s in settings.sources}
    topics = [tp for tp in export.topics_in_window(store, settings) if len(tp.outlets_in("kern")) >= args.min]
    topics.sort(key=lambda tp: (len(tp.outlets_in("kern")), len(tp.outlets)), reverse=True)
    for tp in topics[: args.limit]:
        cat, off = tp.category()
        core, test = tp.outlets_in("kern"), tp.outlets_in("test")
        print(f"\n■ {' · '.join(tp.label_terms(3))}  [{len(core)}/10 Kern, +{len(test)} Test]  {cat or off or '–'}")
        for a in tp.agency_groups():
            print(f"  ⚑ {a['agency']}: {', '.join(a['outletIds'])}")
        for d in sorted(tp.docs, key=lambda d: d.item.ts, reverse=True)[: args.articles]:
            mark = "" if groups.get(d.item.source_id) == "kern" else "  (Test)"
            print(f"  {d.item.ts:%d.%m. %H:%M}  {names.get(d.item.source_id, d.item.source_id):<20} {d.item.title}{mark}")
        if len(tp.docs) > args.articles:
            print(f"  … {len(tp.docs) - args.articles} weitere")
    print(f"\n{len(topics)} Themen mit mindestens {args.min} Kernquellen")


def cmd_status(store, settings, args) -> None:
    for st in store.states():
        err = f"  ✗ {st['last_error']}" if st["last_error"] else ""
        print(f"{st['source_id']:<12} {st['kind']:<8} {st['last_status'] or '–':>4}  {st['last_fetch'] or '–':<21} "
              f"nächster: {st['next_fetch'] or '–':<21} {st['last_items'] or 0:>4} Einträge  {st['url']}{err}")


def main(argv: list[str] | None = None) -> None:
    p = argparse.ArgumentParser(prog="prism_ingest", description="PRISM Ebene 1: Nachrichtenquellen abrufen und Themen erkennen")
    p.add_argument("--no-test", action="store_true", help="nur Kernquellen, ohne sources-test.toml")
    p.add_argument("-q", "--quiet", action="store_true")
    p.add_argument("--no-knowledge", action="store_true",
                   help="keine Fachquellen (Ebene 2) bei OpenAlex und Bundestag-DIP nachschlagen")
    p.add_argument("--public-log", action="store_true",
                   help="für öffentliche Logs: keine Quellennamen oder URLs ausgeben")
    sub = p.add_subparsers(dest="cmd", required=True)
    sp = sub.add_parser("poll", help="fällige Feeds einmal abrufen und exportieren")
    sp.add_argument("--force", action="store_true", help="Zeitplan ignorieren (sparsam verwenden)")
    sp.add_argument("--only", help="nur diese Quellen, z. B. quelle-a,quelle-b")
    sub.add_parser("run", help="Dauerbetrieb im eingestellten Takt")
    sub.add_parser("export", help="Themen neu bündeln und radar.json schreiben")
    sp = sub.add_parser("show", help="Themen mit Überschriften anzeigen (nur lokal)")
    sp.add_argument("--min", type=int, default=2, help="Mindestzahl Kernquellen")
    sp.add_argument("--limit", type=int, default=25)
    sp.add_argument("--articles", type=int, default=8, help="Artikel je Thema")
    sub.add_parser("status", help="Abrufzustand je Feed")
    args = p.parse_args(argv)

    level = logging.CRITICAL if args.public_log else logging.WARNING if args.quiet else logging.INFO
    logging.basicConfig(level=level,
                        format="%(asctime)s %(levelname)s %(message)s", datefmt="%H:%M:%S")
    settings = config.load(include_test=not args.no_test)
    store = Store(settings.db_path, settings.database_url)
    try:
        {"poll": cmd_poll, "run": cmd_run, "export": cmd_export, "show": cmd_show, "status": cmd_status}[args.cmd](store, settings, args)
    finally:
        store.close()


if __name__ == "__main__":
    sys.exit(main())
