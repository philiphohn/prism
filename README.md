# PRISM – Verstehen, was die Welt bewegt.

Klickbarer Frontend-Prototyp für **PRISM**, eine Open-Source-Plattform für verständliche, transparente und überprüfbare Wissensvermittlung zu aktuellen Themen.

> **Hinweis:** Alle Inhalte sind ausdrücklich **Demo-Daten**. Themen, Ereignisse und Zahlen sind realistisch wirkende Beispiele. Wissenschaftliche Quellen sind als Platzhalter gekennzeichnet, Textstellen sind keine Originalzitate. Die zehn Nachrichtenquellen sind neutrale Platzhalter („Medium 1–10“).
>
> **Ausnahme:** Das Live-Themenradar (`/redaktion/live`) zeigt echte Daten aus dem Feed-Abruf in `ingest/`.

## Schnellstart

```bash
npm install
npm run dev     # http://localhost:3000
npm run build && npm start
```

## Was der Prototyp zeigt

| Bereich | Route | Inhalt |
|---|---|---|
| Überblick | `/` | Acht Wissenskarten, sortiert nach Medienabdeckung; Evidenz-Legende; Funktionsprinzip; kein Infinite Scrolling |
| Kategorien | `/kategorie/[id]` | Politik, Gesellschaft, Wirtschaft, Wissenschaft, Technologie – jeweils mit eigener prismatischer Farbe |
| Themenseite | `/thema/[slug]` | Auf einen Blick · Was ist passiert? · Warum relevant? · Wissenschaft · Zahlen · Politischer Kontext · Perspektiven · Offene Fragen · Quellen · Änderungshistorie |
| Suche | `/suche?q=` | Clientseitige Volltextsuche (später: semantische Suche mit pgvector) |
| Governance | `/governance` | Quellenauswahl, Gewichtung, Themenerkennung, blinde Flecken, Evidenzbewertung, KI-Rolle, Korrekturen, Interessen; interaktiver Gewichtungs-Simulator |
| Über PRISM | `/ueber` | Vision, Zielgruppe, Architektur, Fahrplan |
| Redaktion (Demo) | `/redaktion` | Themenradar, KI-Entwürfe, Prüfung jeder Aussage gegen die Textstelle, Bearbeiten, Vier-Augen-Freigabe, Veröffentlichung, Protokoll (lokal gespeichert) |
| Live-Themenradar | `/redaktion/live` | **Echte Daten:** automatisch gebündelte Themen aus den Feeds der Kernquellen, Medienabdeckung entlang des Spektrums, Agenturhinweise, ungeprüfte Vorschläge für Fachquellen (Bundestag-DIP, OpenAlex), Abrufstatus |
| Entwurf prüfen | `/redaktion/live/entwurf/[id]` | **Echte Daten:** KI-Entwurf einer Wissenskarte aus Fachquellen, jede Aussage mit Textstelle und Zitat, automatische Prüfung, Prüfung durch die Redaktion (im Browser gespeichert) |

### Interaktionen

- **Medienabdeckung:** Zehn Segmente je Karte; Klick zeigt, welche Medien berichtet haben. Schraffierte Segmente = Bericht beruht auf derselben Agenturmeldung.
- **Quellenverweise:** Jede zentrale Aussage hat einen anklickbaren Verweis. Das Seitenpanel zeigt Originalquelle, Institution, Datum, Textstelle, Link, Quellentyp, Evidenzstatus und die Begründung der Bewertung.
- **„Evidenz markieren“:** Hebt alle Aussagen nach Evidenzstatus farbig hervor.
- **Evidenzstufen:** Gut belegt · Begrenzte Evidenz · Umstritten · Prognose · Meinungsäußerung (Farbe **und** Symbol).
- **Gewichtungs-Simulator** (Governance): Gewichte einzelner Medien ändern und sehen, wie sich die Themenrangfolge verschiebt.
- **Fehler melden:** Formular auf jeder Themenseite (Demo, sendet nichts).

## Technik

- Next.js 15 (App Router, statisch generiert), TypeScript, Tailwind CSS v4, lucide-react
- Strukturierte Mock-Daten in `src/data/`, Datenmodell in `src/lib/types.ts`
- Datenzugriff gekapselt in `src/lib/api.ts`. Mit gesetzter `PRISM_API_URL` werden stattdessen die REST-Endpunkte des späteren FastAPI-Backends abgefragt (`/api/v1/topics`, `/api/v1/topics/{slug}`, `/api/v1/outlets`).
- **Nachrichtenquellen konfigurieren:** `src/config/news-sources.ts` (Platzhalter der Demo) und `ingest/sources.toml` (echter Abruf; vorerst nicht versioniert, Vorlage `ingest/sources.example.toml`)
- **Feed-Abruf und Themenerkennung (Ebene 1):** Python-Paket in `ingest/`. Es ruft RSS-Feeds und News-Sitemaps höflich ab (robots.txt, ETag, eigener User-Agent) und speichert nur Metadaten in SQLite. Gebündelt wird über gemeinsame Begriffe und die Bedeutung der Überschriften; die Bedeutung berechnet ein kleines offenes Sprachmodell im Abruf selbst, ohne externen KI-Dienst. Einrichtung: `npm run ingest:setup`, Quellen aus der Vorlage in `ingest/sources.toml` eintragen, dann `npm run ingest -- poll`. Online laufen der Abruf über GitHub Actions und der Speicher über Supabase. Die Seite ist per `PRISM_LIVE_PASSWORD` geschützt. Details stehen in [`ingest/README.md`](ingest/README.md).
- Barrierearmut: semantisches HTML, Skip-Link, Fokusführung in Dialogen, Tastaturbedienung, `prefers-reduced-motion`, Evidenz nicht nur über Farbe unterscheidbar

### Geplante Zielarchitektur

Python/FastAPI · PostgreSQL mit pgvector · selbst gehostete Open-Weights-Modelle in einer RAG-Architektur · Anbindung von OpenAlex, Destatis (GENESIS) und Bundestag-DIP.

## Projektstruktur

```
src/
  app/            Seiten (App Router)
  components/     UI-Komponenten (Karten, Overlay, Abdeckung, Themenansicht, Redaktion, Governance)
  config/         Konfigurierbare Nachrichtenquellen
  data/           Demo-Daten (Themen, Redaktions-Entwürfe)
  lib/            Typen, Taxonomie (Kategorien, Evidenz), API-Schicht, Formatierung, Live-Radar
ingest/           Feed-Abruf und Themenerkennung (Python), Vorlage für Quellen in sources.example.toml
```

## Lizenz

Code: AGPL-3.0 · Inhalte: CC BY-SA 4.0
