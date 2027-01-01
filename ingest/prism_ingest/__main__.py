"""Kommandozeile: python -m prism_ingest {poll,run,export,entwerfen,show,status,paare,bewerten}"""

from __future__ import annotations

import argparse
import logging
import signal
import sys
import time
from collections import Counter

from . import config, drafts, evaluate, export, fetch
from .store import Store, now

log = logging.getLogger("prism_ingest")


def _poll(store: Store, settings: config.Settings, force: bool, only: set[str] | None) -> int:
    removed = store.prune(settings.retention_days, {s.id for s in settings.sources})
    if removed:
        log.info("%d alte Einträge gelöscht", removed)
    return fetch.poll(store, settings, force=force, only=only)


def _error_kind(error: str) -> str:
    """Fehlerart ohne Hostnamen oder Inhalte, für öffentliche Logs"""
    low = error.lower()
    if error.startswith(("HTTP ", "robots.txt", "Antwort zu groß")):
        return error
    if error.startswith("nicht lesbar"):
        return "nicht lesbar"
    if "timed out" in low:
        return "Zeitüberschreitung"
    if "ssl" in low or "certificate" in low:
        return "TLS-Fehler"
    if "name or service" in low or "name resolution" in low or "nodename" in low:
        return "Name nicht auflösbar"
    return "Verbindungsfehler"


def _export_due(store: Store, every: int) -> tuple[bool, int | None]:
    """Ob der Export fällig ist, und wie viele Minuten der letzte her ist."""
    last = store.radar_generated_at()
    if not every or last is None:
        return True, None
    age = int((now() - last).total_seconds() // 60)
    # 5 Minuten Spielraum, weil der Takt nicht auf die Sekunde startet
    return age >= every - 5, age


def cmd_poll(store, settings, args) -> None:
    new = _poll(store, settings, args.force, set(args.only.split(",")) if args.only else None)
    due, age = _export_due(store, args.export_every)
    data = None
    made, draft_error = [], None
    if due:
        data = export.write(store, settings, not args.no_knowledge)
        target = "Datenbank" if store.pg else settings.radar_path
        log.info("%d neue Einträge · %d Themen mit mindestens zwei Medien → %s", new, len(data["topics"]), target)
        if args.entwuerfe:
            made, draft_error = drafts.generate(data["topics"], store, settings, args.entwuerfe)
            if made:
                drafts.mark(data["topics"], store)
                export.write(store, settings, data=data)
    else:
        log.info("%d neue Einträge · Export übersprungen, der letzte ist %d Minuten alt", new, age)
    if args.public_log:
        # Öffentliche Logs (GitHub Actions): nur Zahlen, keine Namen oder URLs der Quellen.
        # Fehler nur mit laufender Nummer; welcher Feed das ist, zeigt lokal `status`.
        states = store.states()
        errors = [(i, st["last_error"]) for i, st in enumerate(states, 1) if st["last_error"]]
        result = f"{len(data['topics'])} Themen" if data else f"Export übersprungen (letzter vor {age} Min.)"
        print(f"Abruf abgeschlossen: {new} neue Einträge, {result}, {len(errors)} von {len(states)} Feeds mit Fehler")
        if data:
            print("Bündelung: Begriffe und Bedeutung" if data["stats"]["semantic"] else "Bündelung: nur Begriffe")
        if args.entwuerfe and data:
            models = ", ".join(f"{n}× {m}" for m, n in Counter(d["model"] for d in made).items())
            print(f"Entwürfe für Wissenskarten: {len(made)} neu" + (f" ({models})" if models else ""))
            for d in made:
                flagged = sum(1 for c in d["claims"] if c.get("flag"))
                fits = sum(1 for q in d["sources"] if q.get("fits"))
                print(f"  {len(d['claims'])} Aussagen, {flagged} mit Hinweis der Prüfung,"
                      f" {fits} von {len(d['sources'])} Quellen passend")
            if draft_error:
                # nur Anbieter und Fehlerart, keine Themen
                print(f"  Kein Anbieter hat geantwortet: {draft_error}")
        for i, error in errors:
            print(f"  Feed Nr. {i}: {_error_kind(error)}")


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


def cmd_entwerfen(store, settings, args) -> None:
    """Entwürfe für Wissenskarten aus dem letzten Export erzeugen (Ebene 3)."""
    data = store.radar()
    if not data:
        raise SystemExit("Noch kein Export vorhanden. Zuerst: poll")
    if args.liste:
        for t in drafts.eligible(data["topics"]):
            print(f"{t['id']}  {len(t['coverage']['outletIds'])} Kern  {t['label']}")
        return
    made, error = drafts.generate(data["topics"], store, settings, args.max, args.thema, args.nur_dip)
    if made:
        drafts.mark(data["topics"], store)
        export.write(store, settings, data=data)
    print(f"{len(made)} Entwürfe erzeugt" + (f", danach keine Antwort: {error}" if error else ""))


def cmd_export(store, settings, args) -> None:
    data = export.write(store, settings, not args.no_knowledge)
    log.info("%d Themen exportiert → %s", len(data["topics"]), settings.radar_path)


def cmd_show(store, settings, args) -> None:
    """Zeigt die erkannten Themen mit Überschriften, nur lokal zur Kontrolle der Bündelung."""
    names = {s.id: s.name for s in settings.sources}
    groups = {s.id: s.group for s in settings.sources}
    topics = [tp for tp in export.topics_in_window(store, settings)[0] if len(tp.outlets_in("kern")) >= args.min]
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
    for i, st in enumerate(store.states(), 1):
        err = f"  ✗ {st['last_error']}" if st["last_error"] else ""
        print(f"{i:>3}  {st['source_id']:<12} {st['kind']:<8} {st['last_status'] or '–':>4}  {st['last_fetch'] or '–':<21} "
              f"nächster: {st['next_fetch'] or '–':<21} {st['last_items'] or 0:>4} Einträge  {st['url']}{err}")


def cmd_paare(store, settings, args) -> None:
    path = evaluate.eval_path(settings)
    if path.exists() and not (args.neu or args.mehr):
        raise SystemExit(f"{path} gibt es schon. --mehr N ergänzt sie, --neu ersetzt sie samt allen Bewertungen.")
    if args.pruefen and not args.mehr:
        raise SystemExit("--pruefen braucht --mehr N (Zahl der Prüfpaare)")
    path = evaluate.draw_pairs(store, settings, args.mehr, args.pruefen)
    print(f"Stichprobe → {path}\nSpalte „gleiches_thema“ füllen: j, n oder ? (unklar). Danach: bewerten")


def cmd_bewerten(store, settings, args) -> None:
    rows = evaluate.read_pairs(evaluate.eval_path(settings))
    current = evaluate.current_name()
    specs = [current, *args.variante]
    if args.raster:
        specs += evaluate.grid([0.4, 0.5, 0.6], [j / 100 for j in range(36, 49, 2)], [m / 100 for m in range(45, 66, 5)])
    results = evaluate.score(store, settings, rows, evaluate.variants(list(dict.fromkeys(specs))))
    print(f"{results[0].labeled} bewertete Paare. Intervalle: 90 % der Wiederholungsstichproben.\n")
    print(f"{'Einstellung':<22} {'Genauigkeit':>11} {'Vollständigk.':>13} {'F1':>5} {'F1-Intervall':>13} "
          f"{'Δ zu aktuell':>14} {'Themen':>6} {'geschätzt':>9}")
    for r in sorted(results, key=lambda r: -r.f1)[: args.top]:
        mark = "  ← aktuell" if r.name == current else ""
        lo, hi = r.delta_range
        print(f"{r.name:<22} {r.precision:>11.0%} {r.recall:>13.0%} {r.f1:>5.2f} "
              f"{r.f1_range[0]:>6.2f}–{r.f1_range[1]:.2f} {lo:>+7.2f}–{hi:+.2f} {r.topics:>6} {r.assumed:>9}{mark}")
    print("\nEinstellung: Gewicht der Bedeutung / Schwelle fürs Zuordnen / fürs Zusammenführen; zwei Werte heißen "
          "nur Begriffe. Liegt das Δ-Intervall ganz über 0, ist die Variante wohl wirklich besser.")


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
    sp.add_argument("--export-every", type=int, default=0, metavar="MIN",
                    help="Themen nur neu bündeln und exportieren, wenn der letzte Export so alt ist")
    sp.add_argument("--entwuerfe", type=int, default=0, metavar="N",
                    help="nach dem Export bis zu N Entwürfe für Wissenskarten erzeugen (Ebene 3)")
    sp = sub.add_parser("entwerfen", help="Entwürfe für Wissenskarten aus dem letzten Export erzeugen")
    sp.add_argument("--max", type=int, default=1, help="höchstens so viele Entwürfe")
    sp.add_argument("--thema", help="nur für dieses Thema (ID aus --liste)")
    sp.add_argument("--liste", action="store_true", help="infrage kommende Themen zeigen")
    sp.add_argument("--nur-dip", action="store_true", help="nur Bundestag-Drucksachen, keine Kurzfassungen aus OpenAlex")
    sub.add_parser("run", help="Dauerbetrieb im eingestellten Takt")
    sub.add_parser("export", help="Themen neu bündeln und radar.json schreiben")
    sp = sub.add_parser("show", help="Themen mit Überschriften anzeigen (nur lokal)")
    sp.add_argument("--min", type=int, default=2, help="Mindestzahl Kernquellen")
    sp.add_argument("--limit", type=int, default=25)
    sp.add_argument("--articles", type=int, default=8, help="Artikel je Thema")
    sub.add_parser("status", help="Abrufzustand je Feed")
    sp = sub.add_parser("paare", help="Stichprobe von Artikelpaaren zum Bewerten ziehen (nur lokal)")
    sp.add_argument("--mehr", type=int, help="so viele Paare ergänzen, dort wo das Ergebnis unsicher ist")
    sp.add_argument("--pruefen", metavar="EINSTELLUNG",
                    help="mit --mehr: Prüfpaare aus den Paaren, die erst diese Einstellung zusammenlegt")
    sp.add_argument("--neu", action="store_true", help="vorhandene Stichprobe ersetzen")
    sp = sub.add_parser("bewerten", help="Bündelung an den bewerteten Paaren messen")
    sp.add_argument("variante", nargs="*", help="weitere Einstellungen: Gewicht/Zuordnen/Zusammenführen, z. B. 0.50/0.40/0.55, oder nur Begriffe, z. B. 0.30/0.40")
    sp.add_argument("--raster", action="store_true", help="Schwellenwerte im Raster vergleichen")
    sp.add_argument("--top", type=int, default=15)
    args = p.parse_args(argv)

    level = logging.CRITICAL if args.public_log else logging.WARNING if args.quiet else logging.INFO
    logging.basicConfig(level=level,
                        format="%(asctime)s %(levelname)s %(message)s", datefmt="%H:%M:%S")
    for noisy in ("httpx", "huggingface_hub"):  # Modell-Download protokolliert jede Anfrage
        logging.getLogger(noisy).setLevel(max(level, logging.WARNING))
    settings = config.load(include_test=not args.no_test)
    store = Store(settings.db_path, settings.database_url)
    try:
        commands = {"poll": cmd_poll, "run": cmd_run, "export": cmd_export, "entwerfen": cmd_entwerfen, "show": cmd_show, "status": cmd_status,
                    "paare": cmd_paare, "bewerten": cmd_bewerten}
        commands[args.cmd](store, settings, args)
    finally:
        store.close()


if __name__ == "__main__":
    sys.exit(main())
