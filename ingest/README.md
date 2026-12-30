# ingest/: Abruf der Nachrichtenquellen (Ebene 1)

Ruft die RSS-Feeds und News-Sitemaps der Nachrichtenquellen ab, bündelt ähnliche Artikel lokal zu Themen und schreibt das Ergebnis nach `data/radar.json`. Der Prototyp zeigt es unter **`/redaktion/live`** an.

## Schnellstart

Aus dem Wurzelverzeichnis des Repos:

```bash
npm run ingest:setup        # einmalig: Python-Umgebung mit feedparser anlegen
cp ingest/sources.example.toml ingest/sources.toml   # einmalig: Quellen eintragen
npm run ingest -- poll      # fällige Feeds einmal abrufen und exportieren
npm run ingest -- run       # Dauerbetrieb im eingestellten Takt (Strg+C beendet)
npm run dev                 # dann http://localhost:3000/redaktion/live
```

Weitere Befehle:

| Befehl | Zweck |
|---|---|
| `npm run ingest -- status` | Abrufzustand je Feed (HTTP-Status, nächster Abruf, Fehler) |
| `npm run ingest -- show` | Erkannte Themen **mit Überschriften**, nur lokal im Terminal, zum Prüfen der Bündelung |
| `npm run ingest -- export` | Themen neu bündeln, ohne abzurufen |
| `npm run ingest -- --no-test poll` | nur Kernquellen, ohne `sources-test.toml` |

Voraussetzung ist Python 3.11 oder neuer. Tests: `cd ingest && .venv/bin/python -m unittest discover -s tests -t .`

## Quellen

Die Quellenauswahl ist noch nicht beschlossen. Deshalb sind die Dateien mit den echten Quellen **nicht versioniert** (siehe `.gitignore`). Als Vorlage dient `sources.example.toml`:

```bash
cp ingest/sources.example.toml ingest/sources.toml
```

- **`sources.toml`:** die Kernquellen (`group = "kern"`), in der Reihenfolge des Spektrums von links nach rechts. Nur sie zählen zur Medienabdeckung.
- **`sources-test.toml`** (optional): zusätzliche Quellen mit `group = "test"`. Damit lässt sich die Themenerkennung mit mehr Vielfalt erproben. Sie erscheinen in der Oberfläche getrennt und zählen nicht zur Abdeckung.

Eine Quelle neu aufnehmen:

1. robots.txt und Feed-Bedingungen prüfen.
2. Einen Block `[[source]]` ergänzen.
3. Mit `poll --only <id>` testen.

## Regeln beim Abruf

| Regel | Umsetzung |
|---|---|
| Nur offizielle Feeds und News-Sitemaps | Artikelseiten werden nie abgerufen |
| robots.txt wird beachtet | nach RFC 9309: 24 Stunden gecacht; bei Serverfehlern wird nichts abgerufen |
| Eigener User-Agent | `PRISM-Bot/0.1 (+https://github.com/philiphohn/prism)`. Eine Kontaktadresse lässt sich über `PRISM_BOT_CONTACT="mailto:…"` ergänzen |
| Takt | Feeds alle 10, Sitemaps alle 30 Minuten, jeweils ±20 % |
| Schonung der Server | bedingte Requests (ETag, If-Modified-Since); bei unverändertem Inhalt keine Verarbeitung; mindestens 2 Sekunden Abstand pro Host |
| Fehler | Backoff bei Fehlern und 429/503, `Retry-After` wird beachtet |
| Datensparsamkeit | gespeichert werden nur Überschrift, URL, Zeitstempel, Schlagworte und eine Agenturkennung; keine Teaser, keine Autorennamen, keine Bilder |
| Löschfrist | Einträge werden nach 14 Tagen gelöscht (§ 44b Abs. 2 UrhG) |
| Anzeige | `radar.json` enthält keine Überschriften; die Oberfläche zeigt eigene Themenbezeichnungen und Links |
| Lizenzvorbehalte | `llm_allowed = false` markiert Quellen, deren Inhalte nicht in Sprachmodelle dürfen (z. B. RSL-Lizenzdatei mit `ai-input`). Derzeit nutzt der Abruf ohnehin kein Sprachmodell |

## Wie die Themen entstehen

Es wird kein Sprachmodell verwendet. Der Ablauf:

1. **Begriffe je Artikel:** aus Überschrift, Dachzeile (z. B. „Krieg in der Ukraine: …“), Schlagworten aus Feed und Sitemap und dem URL-Slug.
   - Umlaute werden wie in URLs ausgeschrieben (ä → ae).
   - Deutsche Endungen werden leicht gekürzt.
   - Stoppwörter und interne CMS-Schlagworte fallen weg, etwa „Team First“ oder „2news“.
2. **Gewichtung** nach TF-IDF über alle Artikel der letzten 48 Stunden.
3. **Bündeln:** Jeder Artikel wird in zeitlicher Reihenfolge dem ähnlichsten Thema zugeordnet (Kosinus-Ähnlichkeit ≥ 0,32), sonst eröffnet er ein neues. Danach werden sehr ähnliche Themen zusammengeführt.
4. **Bezeichnung:** die gewichtigsten Substantive des Themas. Namen wie „Harry Potter“ bleiben zusammen.
5. **Kategorie:** die Mehrheitsrubrik aus den URL-Pfaden (`/politik/`, `/wirtschaft/` …). Sport, Unterhaltung und Ratgeber werden markiert.
6. **Agenturmeldungen:** Erkannt werden sie an Agenturkennungen im Feed (`dc:source`), an Agenturpfaden (`/newsticker/dpa_nt/`) und an gleichlautenden Überschriften verschiedener Medien. Als agenturabhängig gilt ein Medium nur, wenn alle seine Artikel zum Thema betroffen sind.

Die Parameter stehen oben in `prism_ingest/cluster.py`.

## Bekannte Grenzen

- **Bezeichnungen:** Sie sind unbearbeitet. Gelegentlich rutscht ein großgeschriebenes Adjektiv vom Satzanfang hinein.
- **Lose Bündel:** Lose verwandte Artikel können ein gemeinsames Thema bilden, etwa mehrere Meldungen aus Sachsen-Anhalt.
- **Ungleiche Erfassung:** Medien mit News-Sitemap werden vollständiger erfasst als Medien mit nur einem Feed.
- **Feed-Bedingungen:** Manche Medien erlauben ihre Feeds nur für private, nicht-kommerzielle Nutzung. Vor dem Livebetrieb braucht es dort eine Erlaubnis. Das wird im Feld `note` der Quelle vermerkt.
