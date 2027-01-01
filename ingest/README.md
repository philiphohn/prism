# ingest/: Abruf der Nachrichtenquellen (Ebene 1)

Ruft die RSS-Feeds und News-Sitemaps der Nachrichtenquellen ab und bündelt ähnliche Artikel zu Themen. Der Prototyp zeigt das Ergebnis unter **`/redaktion/live`** an (passwortgeschützt).

| Betrieb | Speicher | Abruf | Website liest |
|---|---|---|---|
| **lokal** | SQLite (`data/prism.sqlite3`) | `npm run ingest -- poll` oder `run` | `data/radar.json` |
| **online** | Supabase (PostgreSQL), über `PRISM_DATABASE_URL` | GitHub Actions, alle 15 Minuten von Supabase gestartet; Export alle 30 Minuten | Tabelle `prism_radar` |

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
| `npm run ingest -- paare` / `bewerten` | Bündelung an bewerteten Artikelpaaren messen, siehe [Bündelung messen](#bündelung-messen) |
| `npm run ingest -- entwerfen` | Entwürfe für Wissenskarten, siehe [Ebene 3](#entwürfe-für-wissenskarten-ebene-3) |
| `npm run ingest -- --no-test poll` | nur Kernquellen, ohne `sources-test.toml` |

Voraussetzung ist Python 3.11 oder neuer. Tests: `cd ingest && .venv/bin/python -m unittest discover -s tests -t .`

Lokal ist `/redaktion/live` ohne Passwort nur mit `npm run dev` erreichbar. Für `npm start` muss `PRISM_LIVE_PASSWORD` gesetzt sein.

## Online-Betrieb: Supabase, GitHub Actions, Vercel

Vercel hat keine dauerhafte Festplatte und keinen Dauerprozess. Deshalb ruft GitHub Actions die Feeds ab (`.github/workflows/ingest.yml`) und schreibt alles in Supabase. Die Seite auf Vercel liest von dort.

1. **Supabase-Projekt anlegen,** Region *Frankfurt (eu-central-1)*. Unter *Connect* den Connection-String des **Transaction Poolers** kopieren (Port 6543, mit Datenbank-Passwort). Die Tabellen `prism_*` legt der erste Abruf selbst an, mit Row Level Security. Ohne Policies sind sie damit über die öffentliche Supabase-API nicht erreichbar.
2. **GitHub-Secrets setzen** (Repo → Settings → Secrets and variables → Actions):
   ```bash
   gh secret set PRISM_DATABASE_URL                                 # Connection-String einfügen
   gh secret set PRISM_SOURCES_TOML < ingest/sources.toml
   gh secret set PRISM_SOURCES_TEST_TOML < ingest/sources-test.toml # optional
   gh secret set PRISM_BOT_CONTACT                                  # optional, z. B. mailto:…
   ```
3. **Umgebungsvariablen bei Vercel** (Project → Settings → Environment Variables), danach neu deployen:
   - `PRISM_DATABASE_URL`: derselbe Connection-String
   - `PRISM_LIVE_PASSWORD`: Passwort für `/redaktion/live`. Der Benutzername ist beliebig. Ohne Passwort antwortet die Seite online mit 503.
4. **Ersten Abruf starten:** `gh workflow run ingest.yml` oder im Tab *Actions*.
5. **Takt einrichten:** Token anlegen und `supabase-takt.sql` im SQL Editor von Supabase ausführen, die Schritte stehen in der Datei. Danach startet Supabase den Abruf alle 15 Minuten.

Hinweise:
- **Öffentliche Logs:** Die Logs öffentlicher Repos sind öffentlich. Der Workflow läuft deshalb mit `--public-log` und gibt nur Zahlen aus. Fehler stehen dort als „Feed Nr. 5: HTTP 429“. Welcher Feed das ist, zeigt lokal `npm run ingest -- status` in der ersten Spalte, solange die lokalen Quellen dem Secret entsprechen.
- **Sperren gegen Rechenzentren:** Manche Server drosseln Abrufe von GitHub-Adressen (HTTP 429 oder 403), obwohl sie lokal antworten. Der Abruf wartet dann immer länger, bis zu sechs Stunden. Umgehen wir nicht; abhelfen kann nur eine Freigabe durch den Verlag.
- **Takt:** GitHubs eigener Zeitplan (`schedule`) startet Läufe seit Herbst 2026 oft Stunden zu spät oder gar nicht, im Dezember 2026 hier über neun Stunden lang keinen einzigen. Über die API gestartete Läufe beginnen nach Sekunden. Deshalb gibt Supabase den Takt vor, der GitHub-Zeitplan bleibt als Rückfall. Laufen beide, wartet ein Lauf auf den anderen und findet kaum fällige Feeds.
- **Datenvolumen:** Für den Export liest der Lauf das ganze 48-Stunden-Fenster aus Supabase, rund 2,7 MB. Alle 15 Minuten wären das etwa 8 GB im Monat, mehr als die 5 GB des kostenlosen Tarifs. Deshalb exportiert der Workflow nur alle 30 Minuten (`poll --export-every 30`); die Feeds ruft er weiter alle 15 Minuten ab. Den Verbrauch zeigt Supabase unter *Organization → Usage*.
- **Token erneuern:** Das Token für den Takt läuft nach einem Jahr ab. Dann `supabase-takt.sql` mit neuem Token noch einmal ausführen. Ob der Takt läuft, zeigen die Abfragen am Ende der Datei.
- **Quellen ändern:** Lokal `sources.toml` anpassen, dann das Secret neu setzen.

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
| robots.txt wird beachtet | Parser nach RFC 9309 (Protego), 24 Stunden gecacht. Strenger als die RFC: Bei 401, 403, 429, 5xx oder Netzfehlern wird nichts abgerufen |
| Eigener User-Agent | `PRISM-Bot/0.1 (+https://github.com/philiphohn/prism)`. Eine Kontaktadresse lässt sich über `PRISM_BOT_CONTACT="mailto:…"` ergänzen |
| Takt | Feeds alle 10, Sitemaps alle 30 Minuten, jeweils ±20 % |
| Schonung der Server | bedingte Requests (ETag, If-Modified-Since); bei unverändertem Inhalt keine Verarbeitung; mindestens 2 Sekunden Abstand pro Host |
| Fehler | Backoff bei Fehlern und 429/503, `Retry-After` wird beachtet |
| Datensparsamkeit | gespeichert werden nur Überschrift, URL, Zeitstempel, Schlagworte und eine Agenturkennung; keine Teaser, keine Autorennamen, keine Bilder |
| Löschfrist | Einträge werden nach 14 Tagen gelöscht (§ 44b Abs. 2 UrhG) |
| Anzeige | `radar.json` enthält keine Überschriften; die Oberfläche zeigt eigene Themenbezeichnungen und Links |
| Lizenzvorbehalte | `llm_allowed = false` markiert Quellen, deren Inhalte nicht in Sprachmodelle dürfen (z. B. RSL-Lizenzdatei mit `ai-input`). Ihre Überschriften gehen nicht in das Modell für die Bedeutungsvektoren und werden nur über Begriffe gebündelt |

## Wie die Themen entstehen

Kein Text geht an einen externen KI-Dienst. Für die Bedeutung der Überschriften läuft ein kleines offenes Sprachmodell im Abruf selbst. Der Ablauf:

1. **Begriffe je Artikel:** aus Überschrift, Dachzeile (z. B. „Krieg in der Ukraine: …“), Schlagworten aus Feed und Sitemap und dem URL-Slug.
   - Umlaute werden wie in URLs ausgeschrieben (ä → ae).
   - Deutsche Endungen werden leicht gekürzt.
   - Stoppwörter und interne CMS-Schlagworte fallen weg, etwa „Team First“ oder „2news“.
2. **Gewichtung** nach TF-IDF über alle Artikel der letzten 48 Stunden.
3. **Bedeutung je Überschrift:** [jina-embeddings-v2-base-de](https://huggingface.co/jinaai/jina-embeddings-v2-base-de) (Deutsch und Englisch, Apache 2.0) macht aus jeder Überschrift einen Bedeutungsvektor. So finden auch „Luftschlag gegen Havanna“ und „US-Angriff auf Kuba“ zusammen. Das Modell läuft über [fastembed](https://github.com/qdrant/fastembed) auf der CPU, die Gewichte (rund 640 MB) liegen in `data/models/`. Quellen mit `llm_allowed = false` werden nicht eingebettet. Fehlt das Modell, bündelt PRISM nur über Begriffe.
4. **Bündeln:** Jeder Artikel wird in zeitlicher Reihenfolge dem ähnlichsten Thema zugeordnet, sonst eröffnet er ein neues. Danach werden sehr ähnliche Themen zusammengeführt. Die Ähnlichkeit ist je zur Hälfte Begriff und Bedeutung (Kosinus, Zuordnen ab 0,42, Zusammenführen ab 0,45). Wo ein Artikel oder Thema keinen Bedeutungsvektor hat, zählen nur die Begriffe (ab 0,30 bzw. 0,40).
5. **Bezeichnung:** die gewichtigsten Substantive des Themas. Namen wie „Harry Potter“ bleiben zusammen.
6. **Kategorie:** die Mehrheitsrubrik aus den URL-Pfaden (`/politik/`, `/wirtschaft/` …). Sport, Unterhaltung und Ratgeber werden markiert.
7. **Agenturmeldungen:** Erkannt werden sie an Agenturkennungen im Feed (`dc:source`), an Agenturpfaden (`/newsticker/dpa_nt/`) und an gleichlautenden Überschriften verschiedener Medien. Als agenturabhängig gilt ein Medium nur, wenn alle seine Artikel zum Thema betroffen sind.

Die Parameter stehen oben in `prism_ingest/cluster.py`.

## Bündelung messen

Ob die Bündelung gut ist, wird an Artikelpaaren gemessen, die Menschen bewerten. Die Datei `data/eval/paare.csv` enthält Überschriften und Mediennamen und ist deshalb nicht versioniert.

1. **Stichprobe ziehen:** `npm run ingest -- paare` zieht Paare aus verschiedenen Medien, 25 je Schicht. Die Schichten ergeben sich aus der Ähnlichkeit und daraus, ob die aktuelle Einstellung die Artikel zusammenlegt. So landen vor allem Grenzfälle in der Stichprobe.
2. **Bewerten:** in der Spalte `gleiches_thema` je Paar `j`, `n` oder `?` eintragen, z. B. in LibreOffice oder Excel (als CSV, UTF-8 speichern). Ähnlichkeit und Schicht beim Bewerten nicht beachten.
3. **Auswerten:** `npm run ingest -- bewerten` zeigt Genauigkeit und Vollständigkeit der aktuellen Einstellung. Mit `--raster` werden viele Schwellen verglichen, einzelne Einstellungen als Argument: `bewerten 0.50/0.40/0.55` (Gewicht der Bedeutung/Zuordnen/Zusammenführen) oder `bewerten 0.30/0.40` (nur Begriffe).
4. **Nachziehen:** `paare --mehr 100` ergänzt Paare dort, wo eine Schicht groß und ihr Ergebnis unsicher ist. `paare --mehr 40 --pruefen 0.50/0.40/0.55` zieht Prüfpaare aus den Paaren ohne gemeinsame Begriffe, die erst diese Einstellung zusammenlegt. Jede Einstellung wird mit den Prüfpaaren gemessen, die sie selbst zusammenlegt.

**Was die Zahlen bedeuten:**

- **Genauigkeit:** Von den Paaren, die PRISM zusammenlegt, gehören so viele wirklich zusammen. Fehler hier lassen ein Medium über ein Thema „berichten“, über das es nicht berichtet.
- **Vollständigkeit:** Von den Paaren, die zusammengehören, legt PRISM so viele zusammen. Fehler hier zerlegen ein Thema und erzeugen scheinbare blinde Flecken.
- **Intervall:** 90 % der Wiederholungsstichproben liegen darin. Liegt das Δ-Intervall einer Variante ganz über 0, ist sie wohl wirklich besser als die aktuelle Einstellung.

**Was als dasselbe Thema gilt:** dasselbe Ereignis oder dieselbe Nachrichtenlage, samt Reaktionen, Folgen und Hintergründen. Beispiel: der US-Angriff auf Kuba, die Sitzung des UN-Sicherheitsrats dazu und die Reaktion der Bundesregierung. Dauerthemen wie der Ukraine-Krieg zerfallen in einzelne Geschichten, etwa einen Gefangenenaustausch oder einen bestimmten Angriff. Nicht dasselbe Thema sind dasselbe Sachgebiet (zwei verschiedene Unfälle), dieselbe Person in anderem Zusammenhang und gleichartige Serviceartikel ohne gemeinsamen Anlass.

**Stand 31.12.2026:** 474 bewertete Paare aus der Stichprobe vom 30.12., davon 120 Prüfpaare in drei Serien. Bewertet während der Entwicklung, noch nicht von der Redaktion.

| Einstellung | Genauigkeit | Vollständigkeit | F1 (90-%-Intervall) |
|---|---|---|---|
| nur Begriffe, 0,30/0,40 | 83 % | 63 % | 0,72 (0,66–0,76) |
| Begriffe und Bedeutung, 0,50/0,42/0,45 (aktuell) | 91 % | 82 % | 0,86 (0,82–0,90) |

Mit Bedeutung legt PRISM also deutlich mehr zusammengehörige Artikel zusammen und irrt dabei seltener. Verglichen wurden drei Modelle (jina-embeddings-v2-base-de, paraphrase-multilingual-MiniLM-L12-v2 und -mpnet-base-v2); das deutsche Modell lag vorn. Nur über Bedeutung, ohne Begriffe, entstehen Sammelthemen aus allem, was politisch klingt (Genauigkeit um 30 %). Schlagworte zusätzlich zur Überschrift ins Modell zu geben, brachte nichts. Die Werte für 0,30/0,40 liegen über den am 30.12. gemessenen (77 %/60 %), weil die neuen Prüfpaare Paare abdecken, die vorher nur geschätzt waren. Die meisten verbleibenden Fehler sind lose Sammelthemen um Dauerthemen und Service rund um Feiertage.

## Fachquellen (Ebene 2)

Für die 40 Themen mit der höchsten Medienabdeckung (mindestens 3 Kernquellen, ohne Sport, Unterhaltung und Ratgeber) sucht der Export automatisch nach Fachquellen. Gesucht wird mit den Begriffen der Themenbezeichnung, ein Sprachmodell ist nicht beteiligt (`prism_ingest/knowledge.py`).

| Dienst | Suche | Treffer |
|---|---|---|
| **Bundestag-DIP** | Vorgänge der letzten drei Jahre, deren Titel einen der ersten zwei Begriffe enthält | mehr passende Begriffe zuerst, dann die neuesten; höchstens 3 |
| **OpenAlex** | Fachartikel, Übersichtsarbeiten, Buchkapitel und Berichte ab 2015. Begriffe werden über Wikidata ins Englische übertragen, aber nur, wenn Wikidata genau diesen deutschen Begriff kennt | nur Titel mit einem der Suchbegriffe; höchstens 3 |

- **Ungeprüft:** Die Vorschläge sind ausdrücklich ungeprüft. Die Oberfläche zeigt sie so an, zusammen mit den Suchbegriffen. Viele Treffer passen nicht genau, die Redaktion entscheidet.
- **Zwischenspeicher:** Antworten werden in `prism_lookup` zwischengespeichert: DIP 12 Stunden, OpenAlex 24 Stunden, Wikidata 30 Tage. Je Lauf gibt es höchstens 90 neue Anfragen, im Abstand von 0,4 Sekunden.
- **DIP-Schlüssel:** Die DIP-API braucht einen Schlüssel. Ohne eigenen wird der öffentliche Schlüssel aus der DIP-Dokumentation verwendet. Für den Dauerbetrieb einen eigenen bei parlamentsdokumentation@bundestag.de beantragen und als `PRISM_DIP_API_KEY` setzen, als GitHub-Secret und lokal.
- **OpenAlex:** Ist `PRISM_BOT_CONTACT` eine `mailto:`-Adresse, nutzt OpenAlex den schnelleren „polite pool“.
- **Abschalten:** mit `--no-knowledge`.
- **Destatis** folgt später, weil die GENESIS-API eine Registrierung braucht.

## Entwürfe für Wissenskarten (Ebene 3)

Zu den meistbeachteten Themen (mindestens 5 Kernquellen und Vorschläge aus Ebene 2) schreibt ein Sprachmodell einen Entwurf für eine Wissenskarte. Die Redaktion prüft ihn unter `/redaktion/live/entwurf/<id>`; das Live-Radar verlinkt ihn am Thema. Veröffentlicht wird nichts automatisch (`prism_ingest/drafts.py`).

1. **Quellen:** Zu jedem DIP-Vorgang bis zu zwei Drucksachen im Volltext, bevorzugt Antworten der Bundesregierung, Gesetzentwürfe und Beschlussempfehlungen; dazu die Kurzfassungen der OpenAlex-Treffer. **Medientexte gehen nie an das Modell.** Fragen für die Fragestunde fallen weg. Namen einzelner Abgeordneter und Regierungsmitglieder werden entfernt, auch in Sammeldrucksachen wie den Schriftlichen Fragen; Fraktion und Amt bleiben.
2. **Textstellen:** Die Texte werden in Abschnitte von rund 700 Zeichen zerlegt. Die 28 passendsten (höchstens 6 je Quelle) wählt das Bedeutungsmodell aus Ebene 1 aus.
3. **Entwurf:** Das Modell prüft zuerst, welche Quellen passen. Dann schreibt es vier bis zehn Aussagen in den Abschnitten „Warum ist das relevant?“, „Was sagt die Wissenschaft?“, „Zahlen und Fakten“ und „Perspektiven“, jede mit Textstelle, wörtlichem Zitat und Evidenzstatus.
4. **Automatische Prüfung:** Steht das Zitat wörtlich in der Textstelle? Ist es lang genug? Nennt eine Aussage aus einem Antrag oder einer Anfrage deren Urheber, und ist sie als Meinung markiert? Was nicht passt, bekommt einen Hinweis und eine niedrigere Belegstärke.

**Anbieter:** Solange PRISM keine Förderung hat, laufen die Entwürfe über freie Kontingente, die laut ihren Bedingungen nicht mit Anfragen trainieren (Recherche vom 31.12.2026):

| Anbieter | Modell | Freies Kontingent | Hinweis |
|---|---|---|---|
| Google AI Studio (`PRISM_GEMINI_API_KEY`) | gemini-3.5-flash-lite | 500 Anfragen am Tag, 15 je Minute (laut AI Studio, 1.1.2027) | Für Nutzer im EWR gelten die Datenbedingungen der bezahlten Stufe auch im freien Kontingent. Die Klausel, dass Angebote für Nutzer im EWR nur bezahlte Dienste nutzen dürfen, ist vor dem Livebetrieb zu prüfen. |
| Cloudflare Workers AI (`PRISM_CLOUDFLARE_ACCOUNT`, `PRISM_CLOUDFLARE_TOKEN`) | Gemma 4 26B | 10.000 „Neurons“ am Tag, rund 35 Entwürfe | Ersatz, wenn Gemini ausfällt |
| OVHcloud AI Endpoints (`PRISM_LLM_ORDER=ovh`) | z. B. Llama 3.3 70B | anonym nur eine Anfrage je Modell und Tag | nur zum Ausprobieren ohne Schlüssel |

Nicht mehr nutzbar oder ungeeignet: GitHub Models (eingestellt), Mistral (keine freie API), Groq (8.000 Tokens je Minute), NVIDIA (trainiert mit Anfragen).

**Einschalten:** Schlüssel als Secret hinterlegen und die Repository-Variable `PRISM_ENTWUERFE` setzen, z. B. auf 2 (Entwürfe je Export). Höchstens 16 Entwürfe am Tag, je Thema einer pro 24 Stunden. Findet das Modell keine passende Quelle, zählt der Versuch nicht mit; das Radar zeigt dann „KI: keine passende Fachquelle“, und nach 6 Stunden wird das Thema erneut versucht. Ob die Schlüssel stimmen, zeigt `gh workflow run anbieter.yml`: Der Workflow schickt jedem Anbieter einzeln eine kurze Anfrage, auch Cloudflare, das im Abruf nur einspringt, wenn Gemini ausfällt. Lokal: `python -m prism_ingest.llm`. Im Log des Abrufs steht, wie viele Entwürfe von welchem Modell kamen, und wenn kein Anbieter geantwortet hat, warum.

**Lokal:** `npm run ingest -- entwerfen --liste` zeigt die infrage kommenden Themen, `entwerfen --thema <id>` erzeugt einen Entwurf, `--nur-dip` lässt OpenAlex weg. Entwürfe liegen dann in `data/drafts/`.

**Stand 31.12.2026:** Getestet mit Llama 3.3 70B über OVHcloud, nur mit Drucksachen. Der Entwurf zum Kuba-Thema hatte vier belegte Aussagen. Eine davon schrieb eine Einschätzung aus dem Antrag der Linken der US-Regierung zu; das erkennt jetzt die automatische Prüfung. Gemini ist noch nicht getestet, weil der Schlüssel fehlt.

## Bekannte Grenzen

- **Bezeichnungen:** Sie sind unbearbeitet. Gelegentlich rutscht ein großgeschriebenes Adjektiv vom Satzanfang hinein.
- **Lose Bündel:** Lose verwandte Artikel können ein gemeinsames Thema bilden, etwa mehrere Meldungen aus Sachsen-Anhalt oder Personen mit gleichem Vornamen.
- **Große Themen zerfallen:** Teilaspekte mit eigenem Vokabular landen manchmal in einem eigenen Thema. Knapp jedes fünfte zusammengehörige Paar wird nicht zusammengelegt.
- **Sammelthemen:** Dauerthemen wie der Ukraine-Krieg bilden eher ein großes Thema, statt in einzelne Geschichten zu zerfallen. Rund um Feiertage rutschen Servicemeldungen hinein, etwa Öffnungszeiten an Silvester.
- **Rechenzeit:** Online werden alle Überschriften des Zeitfensters bei jedem Lauf neu eingebettet, rund ein bis zwei Minuten. Die Vektoren liegen nicht im Cache von GitHub Actions, weil der bei öffentlichen Repos nicht ganz privat ist. Lokal liegen sie in `data/vectors.npz`.
- **Ungleiche Erfassung:** Medien mit News-Sitemap werden vollständiger erfasst als Medien mit nur einem Feed.
- **Feed-Bedingungen:** Manche Medien erlauben ihre Feeds nur für private, nicht-kommerzielle Nutzung. Vor dem Livebetrieb braucht es dort eine Erlaubnis. Das wird im Feld `note` der Quelle vermerkt.
