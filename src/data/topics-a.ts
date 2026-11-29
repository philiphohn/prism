import type { Topic } from "@/lib/types";
import { para, source } from "./helpers";

const DEMO = "Beispielhafte Textstelle (Demo, kein Originalzitat): ";

export const rentenreform: Topic = {
  slug: "rentenreform",
  title: "Rentenreform: Wie sicher ist das Rentenniveau?",
  category: "politik",
  tags: ["Alterssicherung", "Sozialstaat", "Generationen"],
  teaser:
    "Der Bundestag berät über ein Gesetzespaket, das das Rentenniveau stabilisieren soll. Im Kern geht es darum, wer die steigenden Kosten einer alternden Gesellschaft trägt.",
  relevance:
    "Betrifft rund jede vierte Person in Deutschland direkt als Rentnerin oder Rentner – und alle Beschäftigten über ihre Beiträge.",
  readingMinutes: 6,
  updatedAt: "2026-11-29T08:40:00+01:00",
  coverage: {
    outletIds: ["m1", "m2", "m3", "m4", "m5", "m6", "m7", "m8", "m9"],
    articles: { m1: 4, m2: 3, m3: 5, m4: 3, m5: 1, m6: 2, m7: 6, m8: 2, m9: 3 },
    agencyClusters: [
      {
        agency: "Agentur A",
        outletIds: ["m8", "m9"],
        note: "Die Berichte von Medium 8 und Medium 9 beruhen überwiegend auf derselben Agenturmeldung zur ersten Lesung.",
      },
    ],
    firstSeen: "2026-11-24T06:00:00+01:00",
  },
  evidenceNote: {
    level: "gut-belegt",
    text: "Demografische Grundlagen gut belegt; Langfristwirkungen sind Prognosen.",
  },
  atAGlance: [
    "Ein Gesetzentwurf soll das Rentenniveau für einen festgelegten Zeitraum auf einer Mindesthöhe halten (Demo-Szenario).",
    "Weil geburtenstarke Jahrgänge in Rente gehen, kommen auf jede Rentnerin und jeden Rentner weniger Beitragszahlende.",
    "Ob das Niveau über Beiträge, Steuern oder ein höheres Rentenalter finanziert werden sollte, ist politisch umstritten.",
    "Langfristige Kostenschätzungen sind Prognosen und hängen stark von Annahmen zu Beschäftigung und Zuwanderung ab.",
  ],
  whatHappened: [
    para(
      ["Die Bundesregierung hat einen Gesetzentwurf vorgelegt, der eine Untergrenze für das Rentenniveau festschreiben soll.", "gut-belegt", "r-dip1"],
      ["In dieser Woche fand die erste Lesung im Bundestag statt; der Entwurf wurde anschließend an den Ausschuss für Arbeit und Soziales überwiesen.", "gut-belegt", "r-dip2"],
    ),
    para(
      "Das Rentenniveau beschreibt dabei nicht die Höhe einer einzelnen Rente, sondern ",
      ["das Verhältnis einer Standardrente nach 45 Beitragsjahren zum Durchschnittsverdienst.", "gut-belegt", "r-sgb"],
      " Einzelne Renten können deutlich darüber oder darunter liegen.",
    ),
  ],
  whyRelevant: [
    para(
      ["Die gesetzliche Rente ist umlagefinanziert: Die heutigen Beiträge finanzieren die heutigen Renten.", "gut-belegt", "r-sgb"],
      " Verändert sich das Verhältnis von Erwerbstätigen zu Rentenbeziehenden, verschiebt sich die Last zwischen den Generationen.",
    ),
    para(
      ["Für viele Haushalte ist die gesetzliche Rente die wichtigste Einkommensquelle im Alter.", "gut-belegt", "r-destatis1"],
      " Entscheidungen über Niveau, Beiträge und Renteneintrittsalter wirken deshalb unmittelbar auf Lebensplanung und Altersarmut.",
    ),
  ],
  science: [
    para(
      ["Ökonomische Studien zeigen übereinstimmend, dass der demografische Wandel den Finanzierungsdruck auf umlagefinanzierte Systeme erhöht.", "gut-belegt", "r-oa1"],
      " Uneinig ist die Forschung darüber, welcher Ausgleichsmechanismus gesellschaftlich am verträglichsten ist.",
    ),
    para(
      ["Modellrechnungen deuten darauf hin, dass eine höhere Erwerbsbeteiligung von Frauen und Älteren den Anstieg der Beitragssätze dämpfen kann.", "begrenzt", "r-oa2"],
      ["Wie stark dieser Effekt ausfällt, hängt jedoch erheblich von den getroffenen Annahmen ab.", "prognose", "r-oa2"],
    ),
  ],
  facts: [
    {
      label: "Personen ab 67 Jahren",
      value: "16,4",
      unit: "Mio.",
      note: "Demo-Wert zur Veranschaulichung. Im Livebetrieb aus der Bevölkerungsfortschreibung von Destatis.",
      sourceId: "r-destatis1",
      series: [
        { label: "2000", value: 11.6 },
        { label: "2010", value: 13.4 },
        { label: "2020", value: 15.9 },
        { label: "2025", value: 16.4 },
      ],
    },
    {
      label: "Beitragszahlende je Rentenbeziehenden",
      value: "≈ 2",
      note: "Demo-Wert. Zeigt das Verhältnis, das für die Umlagefinanzierung entscheidend ist.",
      sourceId: "r-destatis1",
    },
    {
      label: "Beitragssatz zur Rentenversicherung",
      value: "18,6",
      unit: "%",
      note: "Demo-Wert. Je zur Hälfte von Arbeitgebern und Beschäftigten getragen.",
      sourceId: "r-sgb",
    },
  ],
  political: [
    { date: "2026-11-26", title: "Erste Lesung des Gesetzentwurfs zur Stabilisierung des Rentenniveaus", kind: "Plenardebatte", status: "Überwiesen an Ausschuss", sourceId: "r-dip2" },
    { date: "2026-11-12", title: "Gesetzentwurf der Bundesregierung (Demo-Platzhalter)", kind: "Gesetzentwurf", status: "Eingebracht", sourceId: "r-dip1" },
    { date: "2026-10-02", title: "Kleine Anfrage zur Entwicklung der Altersarmut (Demo-Platzhalter)", kind: "Kleine Anfrage", status: "Beantwortet", sourceId: "r-dip3" },
  ],
  perspectivesIntro:
    "In der Rentendebatte geht es weniger um Fakten als um Verteilungsfragen. Die folgenden Positionen beruhen alle auf denselben demografischen Grundlagen, ziehen daraus aber unterschiedliche Schlüsse.",
  perspectives: [
    {
      id: "p1",
      label: "Niveau sichern",
      holders: "u. a. Gewerkschaften, Sozialverbände",
      summary: "Ein stabiles Rentenniveau sei notwendig, um Altersarmut zu verhindern und Vertrauen in das System zu erhalten.",
      arguments: para(
        ["Sinkt das Niveau, steigt der Anteil von Menschen, die im Alter auf ergänzende Leistungen angewiesen sind.", "begrenzt", "r-oa3"],
        ["Die Gesellschaft solle die Kosten solidarisch tragen, etwa über Steuerzuschüsse.", "meinung"],
      ),
      support: "begrenzt",
    },
    {
      id: "p2",
      label: "Beiträge begrenzen",
      holders: "u. a. Arbeitgeberverbände, Teile der Ökonomie",
      summary: "Steigende Beiträge belasteten Beschäftigte und Unternehmen; die Lasten müssten zwischen den Generationen fairer verteilt werden.",
      arguments: para(
        ["Höhere Lohnnebenkosten können die Beschäftigung dämpfen.", "umstritten", "r-oa1"],
        ["Das Renteneintrittsalter solle an die Lebenserwartung gekoppelt werden.", "meinung"],
      ),
      support: "umstritten",
    },
    {
      id: "p3",
      label: "System erweitern",
      holders: "u. a. Teile der Wissenschaft und Parteien",
      summary: "Mehr Menschen – etwa Selbstständige oder Beamtinnen und Beamte – sollten in die gesetzliche Rente einzahlen.",
      arguments: para(
        ["Eine breitere Versichertenbasis würde kurzfristig Einnahmen erhöhen, langfristig aber auch Ansprüche erzeugen.", "prognose", "r-oa2"],
      ),
      support: "prognose",
    },
  ],
  unknowns: [
    "Wie sich Zuwanderung und Erwerbsbeteiligung in den 2030er-Jahren entwickeln, ist nur in Szenarien abschätzbar.",
    "Die Gesamtkosten des Gesetzes über die Haltelinie hinaus sind nicht abschließend beziffert.",
    "Wie stark ein stabiles Rentenniveau Altersarmut tatsächlich verringert, ist empirisch nur eingeschränkt untersucht.",
  ],
  sources: [
    source({ id: "r-dip1", provider: "Bundestag-DIP", title: "[Demo] Gesetzentwurf zur Stabilisierung des Rentenniveaus", institution: "Bundesregierung / Deutscher Bundestag", date: "2026-11-12", excerpt: DEMO + "Mit dem Gesetz wird eine Untergrenze für das Sicherungsniveau vor Steuern festgelegt …", evidence: "gut-belegt", rationale: "Primärdokument des Gesetzgebungsverfahrens. Belegt, was beabsichtigt ist – nicht, welche Wirkung eintritt.", query: "Rentenniveau Gesetzentwurf" }),
    source({ id: "r-dip2", provider: "Bundestag-DIP", title: "[Demo] Plenarprotokoll – Erste Beratung", institution: "Deutscher Bundestag", date: "2026-11-26", excerpt: DEMO + "Der Gesetzentwurf wird zur federführenden Beratung an den Ausschuss für Arbeit und Soziales überwiesen.", evidence: "gut-belegt", rationale: "Amtliches Protokoll; dokumentiert den Verfahrensstand eindeutig.", query: "Rentenniveau Plenarprotokoll" }),
    source({ id: "r-dip3", provider: "Bundestag-DIP", title: "[Demo] Antwort der Bundesregierung auf eine Kleine Anfrage zur Altersarmut", institution: "Deutscher Bundestag", date: "2026-10-02", excerpt: DEMO + "Die Bundesregierung verweist auf die Grundsicherungsstatistik …", evidence: "gut-belegt", rationale: "Amtliche Auskunft; Zahlen stammen aus amtlicher Statistik.", query: "Altersarmut Kleine Anfrage" }),
    source({ id: "r-sgb", provider: "Originaldokument", title: "Sozialgesetzbuch Sechstes Buch (SGB VI) – Gesetzliche Rentenversicherung", institution: "Bundesministerium der Justiz", author: "Gesetzgeber", date: "2026-01-01", excerpt: DEMO + "Die Ausgaben eines Kalenderjahres werden durch die Einnahmen des gleichen Kalenderjahres gedeckt (Umlageverfahren).", url: "https://www.gesetze-im-internet.de/sgb_6/", evidence: "gut-belegt", rationale: "Gesetzestext ist die maßgebliche Quelle für Funktionsweise und Begriffe." }),
    source({ id: "r-destatis1", provider: "Destatis", title: "[Demo] Bevölkerung nach Altersgruppen – Fortschreibung", institution: "Statistisches Bundesamt", date: "2026-06-20", excerpt: DEMO + "Die Zahl der Personen im Alter ab 67 Jahren ist in den vergangenen Jahrzehnten kontinuierlich gestiegen.", evidence: "gut-belegt", rationale: "Amtliche Vollerhebung bzw. Fortschreibung mit dokumentierter Methodik." }),
    source({ id: "r-oa1", provider: "OpenAlex", title: "[Demo-Platzhalter] Übersichtsarbeit: Demografischer Wandel und umlagefinanzierte Rentensysteme", institution: "Wissenschaftliche Fachzeitschrift (Platzhalter)", date: "2024-03-01", excerpt: DEMO + "Die Alterung der Bevölkerung erhöht in nahezu allen betrachteten Ländern den Finanzierungsbedarf …", evidence: "gut-belegt", rationale: "Übersichtsarbeiten bündeln viele Einzelstudien. Im Livebetrieb wird hier eine konkrete, über OpenAlex gefundene Publikation verlinkt.", query: "pay-as-you-go pension demographic change review" }),
    source({ id: "r-oa2", provider: "OpenAlex", title: "[Demo-Platzhalter] Modellstudie: Erwerbsbeteiligung und Beitragssatzentwicklung", institution: "Wirtschaftsforschungsinstitut (Platzhalter)", date: "2025-09-15", excerpt: DEMO + "Unter der Annahme steigender Erwerbsquoten fällt der Anstieg des Beitragssatzes geringer aus.", evidence: "prognose", rationale: "Simulationsmodell – Ergebnisse gelten nur unter den getroffenen Annahmen.", query: "labour force participation pension contribution rate simulation Germany" }),
    source({ id: "r-oa3", provider: "OpenAlex", title: "[Demo-Platzhalter] Empirische Studie: Rentenniveau und Grundsicherungsbezug", institution: "Universität (Platzhalter)", date: "2023-11-10", excerpt: DEMO + "Es zeigt sich ein Zusammenhang zwischen niedrigeren Rentenansprüchen und dem Bezug ergänzender Leistungen.", evidence: "begrenzt", rationale: "Korrelationsstudie mit einem Land und begrenztem Zeitraum – Kausalität nicht nachgewiesen.", query: "old-age poverty pension level Germany" }),
  ],
  history: [
    { date: "2026-11-29T08:40:00+01:00", version: "1.3", type: "Aktualisierung", description: "Abschnitt „Politischer Kontext“ um die erste Lesung ergänzt.", reason: "Neues Plenarprotokoll im Bundestag-DIP verfügbar.", editor: "Redaktion (Demo)" },
    { date: "2026-11-27T16:10:00+01:00", version: "1.2", type: "Korrektur", description: "Definition des Rentenniveaus präzisiert („Standardrente nach 45 Beitragsjahren“).", reason: "Hinweis aus der Community: Die vorherige Formulierung war missverständlich.", editor: "Redaktion (Demo)" },
    { date: "2026-11-25T10:00:00+01:00", version: "1.1", type: "Neubewertung", description: "Aussage zu Lohnnebenkosten von „Begrenzte Evidenz“ auf „Umstritten“ gesetzt.", reason: "Weitere Studien mit abweichenden Ergebnissen gefunden.", editor: "Redaktion (Demo)" },
    { date: "2026-11-24T18:30:00+01:00", version: "1.0", type: "Erstveröffentlichung", description: "Wissenskarte erstellt.", reason: "Thema von 7 der 10 Medien aufgegriffen.", editor: "Redaktion (Demo)" },
  ],
};

export const kiArbeitsplatz: Topic = {
  slug: "ki-am-arbeitsplatz",
  title: "Künstliche Intelligenz am Arbeitsplatz",
  category: "technologie",
  tags: ["Arbeitswelt", "Digitalisierung", "Regulierung"],
  teaser:
    "KI-Werkzeuge verändern Büroarbeit, Verwaltung und Dienstleistungen. Wie viele Tätigkeiten betroffen sind und ob Jobs verloren gehen oder entstehen, ist weniger klar, als viele Schlagzeilen nahelegen.",
  relevance:
    "Fast alle Berufsgruppen sind betroffen – nicht unbedingt durch Jobverlust, sondern durch veränderte Aufgaben und neue Qualifikationsanforderungen.",
  readingMinutes: 7,
  updatedAt: "2026-11-28T17:15:00+01:00",
  coverage: {
    outletIds: ["m1", "m3", "m4", "m5", "m6", "m7", "m9", "m10"],
    articles: { m1: 2, m3: 3, m4: 2, m5: 2, m6: 4, m7: 7, m9: 1, m10: 5 },
    agencyClusters: [],
    firstSeen: "2026-11-20T09:00:00+01:00",
  },
  evidenceNote: {
    level: "umstritten",
    text: "Kurzfristige Effekte begrenzt belegt; Arbeitsmarktprognosen umstritten.",
  },
  atAGlance: [
    "Ein wachsender Anteil von Unternehmen setzt KI-Werkzeuge ein, vor allem für Texte, Übersetzungen und Datenauswertung.",
    "Studien messen meist, welche Tätigkeiten KI theoretisch übernehmen könnte – nicht, wie viele Jobs tatsächlich wegfallen.",
    "Erste Untersuchungen zeigen Produktivitätsgewinne in bestimmten Aufgaben, die Ergebnisse lassen sich aber nicht einfach verallgemeinern.",
    "Die EU-KI-Verordnung stellt Pflichten für KI-Systeme im Personalbereich auf.",
  ],
  whatHappened: [
    para(
      ["Neue Erhebungen zeigen, dass immer mehr Unternehmen in Deutschland KI-Anwendungen nutzen.", "gut-belegt", "k-destatis"],
      " Parallel diskutieren Sozialpartner, wie Beschäftigte an der Einführung beteiligt werden sollen.",
    ),
    para(
      ["Im Bundestag wurde eine Anhörung zu den Auswirkungen von KI auf den Arbeitsmarkt durchgeführt.", "gut-belegt", "k-dip"],
    ),
  ],
  whyRelevant: [
    para(
      ["KI kann Routinetätigkeiten in Wissensberufen übernehmen, die bislang als wenig automatisierbar galten.", "begrenzt", "k-oa1"],
      " Damit betrifft der Wandel andere Gruppen als frühere Automatisierungswellen in der Industrie.",
    ),
    para(
      ["Für KI-Systeme, die über Einstellungen oder Beförderungen mitentscheiden, gelten nach EU-Recht besondere Anforderungen.", "gut-belegt", "k-aiact"],
    ),
  ],
  science: [
    para(
      ["Experimentelle Studien zeigen für einzelne Aufgaben, etwa im Kundenservice oder beim Schreiben, messbare Produktivitätsgewinne.", "begrenzt", "k-oa2"],
      ["Die Gewinne fallen in mehreren Studien bei weniger erfahrenen Beschäftigten höher aus.", "begrenzt", "k-oa2"],
    ),
    para(
      ["Schätzungen, wie viele Arbeitsplätze langfristig wegfallen oder entstehen, gehen weit auseinander.", "umstritten", "k-oa1", "k-oa3"],
      " Viele Studien messen das technische Potenzial, nicht die tatsächliche Einführung in Betrieben.",
    ),
  ],
  facts: [
    {
      label: "Unternehmen, die KI nutzen",
      value: "20",
      unit: "%",
      note: "Demo-Wert. Im Livebetrieb aus der Destatis-Erhebung zur IKT-Nutzung in Unternehmen.",
      sourceId: "k-destatis",
      series: [
        { label: "2021", value: 11 },
        { label: "2023", value: 12 },
        { label: "2024", value: 20 },
        { label: "2025", value: 27 },
      ],
    },
    {
      label: "Häufigster Einsatzzweck",
      value: "Texte & Sprache",
      note: "Demo-Angabe zur Veranschaulichung der Struktur der Statistik.",
      sourceId: "k-destatis",
    },
  ],
  political: [
    { date: "2026-11-18", title: "Öffentliche Anhörung „KI und Arbeitswelt“ (Demo-Platzhalter)", kind: "Ausschuss", status: "Durchgeführt", sourceId: "k-dip" },
    { date: "2024-07-12", title: "EU-Verordnung über künstliche Intelligenz veröffentlicht", kind: "Beschluss", status: "In Kraft, gestaffelte Anwendung", sourceId: "k-aiact" },
  ],
  perspectivesIntro:
    "Die Debatte vermischt häufig belegte Effekte, Prognosen und Erwartungen. Wir trennen sie hier ausdrücklich.",
  perspectives: [
    {
      id: "p1",
      label: "Produktivitätschance",
      holders: "u. a. Unternehmen, Teile der Ökonomie",
      summary: "KI könne Fachkräftemangel abfedern und Beschäftigte von Routine entlasten.",
      arguments: para(["In einzelnen Aufgaben sind Produktivitätsgewinne experimentell belegt.", "begrenzt", "k-oa2"]),
      support: "begrenzt",
    },
    {
      id: "p2",
      label: "Risiko für Beschäftigte",
      holders: "u. a. Gewerkschaften, Datenschutzorganisationen",
      summary: "Ohne Mitbestimmung drohten Arbeitsverdichtung, Überwachung und Abwertung von Qualifikationen.",
      arguments: para(
        ["KI-gestützte Leistungskontrolle ist rechtlich und ethisch problematisch.", "meinung"],
        ["Für Hochrisiko-Anwendungen im Personalwesen schreibt das EU-Recht menschliche Aufsicht vor.", "gut-belegt", "k-aiact"],
      ),
      support: "meinung",
    },
    {
      id: "p3",
      label: "Massiver Jobverlust",
      holders: "vereinzelt in öffentlichen Debatten",
      summary: "KI werde in kurzer Zeit einen Großteil der Bürojobs ersetzen.",
      arguments: para(["Für einen kurzfristigen, massenhaften Arbeitsplatzabbau gibt es bislang keine belastbaren Belege.", "begrenzt", "k-oa3"]),
      support: "prognose",
      weightNote: "Diese Position wird häufig zitiert, ist aber durch die vorliegende Forschung deutlich schwächer gestützt als die anderen. Wir stellen sie deshalb nicht gleichrangig dar.",
    },
  ],
  unknowns: [
    "Wie schnell Betriebe KI tatsächlich in Arbeitsprozesse integrieren, ist kaum erforscht.",
    "Ob Produktivitätsgewinne zu höheren Löhnen, kürzeren Arbeitszeiten oder Stellenabbau führen, ist offen.",
    "Langfristige Effekte auf Qualifikation und Ausbildung lassen sich bisher nicht messen.",
  ],
  sources: [
    source({ id: "k-destatis", provider: "Destatis", title: "[Demo] Nutzung von Künstlicher Intelligenz in Unternehmen", institution: "Statistisches Bundesamt", date: "2026-11-20", excerpt: DEMO + "Der Anteil der Unternehmen, die KI-Technologien einsetzen, ist gegenüber dem Vorjahr gestiegen.", evidence: "gut-belegt", rationale: "Amtliche Unternehmensbefragung mit großer Stichprobe und EU-weit harmonisierter Methodik." }),
    source({ id: "k-dip", provider: "Bundestag-DIP", title: "[Demo] Anhörung im Ausschuss für Arbeit und Soziales", institution: "Deutscher Bundestag", date: "2026-11-18", excerpt: DEMO + "Die Sachverständigen äußerten sich zu Chancen und Risiken des KI-Einsatzes in Betrieben.", evidence: "gut-belegt", rationale: "Dokumentiert den parlamentarischen Vorgang. Stellungnahmen der Sachverständigen sind Positionen.", query: "Künstliche Intelligenz Arbeitswelt Anhörung" }),
    source({ id: "k-aiact", provider: "Originaldokument", title: "Verordnung (EU) 2024/1689 über künstliche Intelligenz", institution: "Europäische Union", author: "Europäisches Parlament und Rat", date: "2024-07-12", excerpt: DEMO + "KI-Systeme, die für Einstellung oder Auswahl natürlicher Personen verwendet werden sollen, gelten als Hochrisiko-KI-Systeme.", url: "https://eur-lex.europa.eu/eli/reg/2024/1689/oj", evidence: "gut-belegt", rationale: "Rechtsverbindlicher Text im Amtsblatt der EU." }),
    source({ id: "k-oa1", provider: "OpenAlex", title: "[Demo-Platzhalter] Studie zur Exposition von Berufen gegenüber generativer KI", institution: "Forschungseinrichtung (Platzhalter)", date: "2024-05-01", excerpt: DEMO + "Ein großer Teil der Tätigkeiten in Büroberufen weist eine hohe theoretische Exposition auf.", evidence: "begrenzt", rationale: "Misst technisches Potenzial, nicht tatsächliche Einführung oder Beschäftigungseffekte.", query: "occupational exposure generative AI" }),
    source({ id: "k-oa2", provider: "OpenAlex", title: "[Demo-Platzhalter] Feldexperiment: Generative KI und Produktivität im Kundenservice", institution: "Universität (Platzhalter)", date: "2025-02-01", excerpt: DEMO + "Beschäftigte mit KI-Unterstützung bearbeiteten mehr Anfragen pro Stunde; der Effekt war bei Berufseinsteigern am größten.", evidence: "begrenzt", rationale: "Methodisch stark (Experiment), aber auf eine Branche und ein Unternehmen begrenzt.", query: "generative AI productivity customer support field experiment" }),
    source({ id: "k-oa3", provider: "OpenAlex", title: "[Demo-Platzhalter] Übersicht: Arbeitsmarktprognosen zur Automatisierung im Vergleich", institution: "Wirtschaftsforschungsinstitut (Platzhalter)", date: "2025-10-01", excerpt: DEMO + "Die Prognosen unterscheiden sich je nach Methode um ein Vielfaches.", evidence: "umstritten", rationale: "Zeigt die große Spannweite der Prognosen – ein Hinweis auf hohe Unsicherheit.", query: "automation employment forecasts comparison" }),
  ],
  history: [
    { date: "2026-11-28T17:15:00+01:00", version: "1.2", type: "Ergänzung", description: "Neue Destatis-Erhebung eingebunden.", reason: "Veröffentlichung aktueller amtlicher Zahlen.", editor: "Redaktion (Demo)" },
    { date: "2026-11-22T11:00:00+01:00", version: "1.1", type: "Neubewertung", description: "Position „Massiver Jobverlust“ mit Gewichtungshinweis versehen.", reason: "Vermeidung einer falschen Ausgewogenheit (False Balance).", editor: "Redaktion (Demo)" },
    { date: "2026-11-20T15:00:00+01:00", version: "1.0", type: "Erstveröffentlichung", description: "Wissenskarte erstellt.", reason: "Thema von 6 der 10 Medien aufgegriffen.", editor: "Redaktion (Demo)" },
  ],
};

export const energiewende: Topic = {
  slug: "energiewende",
  title: "Energiewende: Stand beim Ausbau der Erneuerbaren",
  category: "wissenschaft",
  tags: ["Klima", "Strom", "Netze"],
  teaser:
    "Der Anteil erneuerbarer Energien am Stromverbrauch wächst. Engpässe liegen zunehmend nicht bei der Erzeugung, sondern bei Netzen, Speichern und Genehmigungen.",
  relevance:
    "Entscheidet mit über Strompreise, Versorgungssicherheit und das Erreichen der Klimaziele.",
  readingMinutes: 6,
  updatedAt: "2026-11-28T09:30:00+01:00",
  coverage: {
    outletIds: ["m1", "m2", "m3", "m4", "m6", "m7", "m10"],
    articles: { m1: 2, m2: 2, m3: 3, m4: 2, m6: 1, m7: 4, m10: 2 },
    agencyClusters: [
      { agency: "Agentur B", outletIds: ["m1", "m4", "m10"], note: "Drei Medien stützen sich auf dieselbe Agenturmeldung zu neuen Ausbauzahlen; eigenständige Recherche nur bei Medium 7." },
    ],
    firstSeen: "2026-11-25T07:30:00+01:00",
  },
  evidenceNote: { level: "gut-belegt", text: "Erzeugungsdaten gut belegt; Kosten- und Netzprognosen mit Unsicherheiten." },
  atAGlance: [
    "Erneuerbare Energien decken inzwischen mehr als die Hälfte des Stromverbrauchs (Demo-Wert).",
    "Der Ausbau der Übertragungsnetze hält mit dem Ausbau von Wind- und Solaranlagen nicht Schritt.",
    "Dass der Ausstoß von Treibhausgasen im Stromsektor gesunken ist, ist gut belegt.",
    "Wie sich die Strompreise langfristig entwickeln, ist Gegenstand von Prognosen.",
  ],
  whatHappened: [
    para(
      ["Neue amtliche Zahlen zeigen einen weiteren Anstieg der Stromerzeugung aus erneuerbaren Quellen.", "gut-belegt", "e-destatis"],
      ["Gleichzeitig musste in mehreren Regionen Windstrom abgeregelt werden, weil Netzkapazitäten fehlten.", "gut-belegt", "e-dok"],
    ),
  ],
  whyRelevant: [
    para(
      ["Der Stromsektor ist für einen erheblichen Teil der Treibhausgasemissionen in Deutschland verantwortlich.", "gut-belegt", "e-destatis"],
      " Fortschritte hier sind Voraussetzung für die Elektrifizierung von Verkehr und Wärme.",
    ),
  ],
  science: [
    para(
      ["Energiesystemmodelle kommen übereinstimmend zu dem Ergebnis, dass ein hoher Anteil erneuerbarer Energien technisch machbar ist, wenn Netze und Speicher ausgebaut werden.", "gut-belegt", "e-oa1"],
      ["Bei den Kosten unterschiedlicher Ausbaupfade weichen die Modelle deutlich voneinander ab.", "prognose", "e-oa1", "e-oa2"],
    ),
  ],
  facts: [
    {
      label: "Anteil Erneuerbarer an der Bruttostromerzeugung",
      value: "56",
      unit: "%",
      note: "Demo-Wert. Im Livebetrieb aus der Destatis-Statistik zur Stromerzeugung.",
      sourceId: "e-destatis",
      series: [
        { label: "2015", value: 30 },
        { label: "2019", value: 40 },
        { label: "2022", value: 44 },
        { label: "2025", value: 56 },
      ],
    },
    { label: "Wichtigste erneuerbare Quelle", value: "Windkraft", note: "Demo-Angabe.", sourceId: "e-destatis" },
  ],
  political: [
    { date: "2026-11-14", title: "Antrag zur Beschleunigung des Netzausbaus (Demo-Platzhalter)", kind: "Antrag", status: "Im Ausschuss", sourceId: "e-dip" },
  ],
  perspectivesIntro: "Dass der Umbau notwendig ist, um Klimaziele zu erreichen, ist wissenschaftlich weitgehend unstrittig. Umstritten sind Tempo, Kostenverteilung und Technologiemix.",
  perspectives: [
    { id: "p1", label: "Ausbau beschleunigen", holders: "u. a. Umweltverbände, Branche der Erneuerbaren", summary: "Genehmigungen und Netzausbau müssten deutlich schneller werden.", arguments: para(["Netzengpässe führen bereits heute zur Abregelung von Anlagen.", "gut-belegt", "e-dok"]), support: "gut-belegt" },
    { id: "p2", label: "Kosten im Blick behalten", holders: "u. a. Industrieverbände, Verbraucherschutz", summary: "Netzentgelte und Umlagen dürften Haushalte und Industrie nicht überfordern.", arguments: para(["Die Netzkosten werden in den kommenden Jahren steigen.", "prognose", "e-oa2"], ["Die Kosten sollten stärker aus dem Haushalt getragen werden.", "meinung"]), support: "prognose" },
  ],
  unknowns: [
    "Wie schnell sich Großspeicher und Wasserstoff wirtschaftlich durchsetzen.",
    "Wie stark der Strombedarf durch Wärmepumpen, E-Autos und Rechenzentren tatsächlich steigt.",
  ],
  sources: [
    source({ id: "e-destatis", provider: "Destatis", title: "[Demo] Bruttostromerzeugung nach Energieträgern", institution: "Statistisches Bundesamt", date: "2026-11-25", excerpt: DEMO + "Der Anteil der erneuerbaren Energieträger an der Stromerzeugung ist weiter gestiegen.", evidence: "gut-belegt", rationale: "Amtliche Erhebung mit Meldepflicht der Erzeuger." }),
    source({ id: "e-dok", provider: "Originaldokument", title: "[Demo] Bericht der Bundesnetzagentur zu Netzengpassmanagement", institution: "Bundesnetzagentur", author: "Bundesnetzagentur", date: "2026-10-30", excerpt: DEMO + "Die Menge der abgeregelten Strommengen aus Windenergieanlagen hat zugenommen.", url: "https://www.bundesnetzagentur.de", evidence: "gut-belegt", rationale: "Behördliche Primärdaten aus den Meldungen der Netzbetreiber." }),
    source({ id: "e-dip", provider: "Bundestag-DIP", title: "[Demo] Antrag zur Beschleunigung des Stromnetzausbaus", institution: "Deutscher Bundestag", date: "2026-11-14", excerpt: DEMO + "Der Bundestag wolle beschließen, Planungs- und Genehmigungsverfahren weiter zu verkürzen.", evidence: "meinung", rationale: "Ein Antrag formuliert politische Forderungen – er ist kein Beleg für Tatsachen.", query: "Netzausbau Antrag" }),
    source({ id: "e-oa1", provider: "OpenAlex", title: "[Demo-Platzhalter] Vergleich von Energiesystemmodellen für ein klimaneutrales Deutschland", institution: "Forschungsverbund (Platzhalter)", date: "2024-06-01", excerpt: DEMO + "Alle betrachteten Szenarien erreichen Klimaneutralität, unterscheiden sich jedoch in Kosten und Technologiemix.", evidence: "gut-belegt", rationale: "Modellvergleich mehrerer unabhängiger Institute erhöht die Belastbarkeit.", query: "energy system models Germany climate neutrality comparison" }),
    source({ id: "e-oa2", provider: "OpenAlex", title: "[Demo-Platzhalter] Szenarioanalyse zu Netzkosten und Strompreisen", institution: "Universität (Platzhalter)", date: "2025-04-01", excerpt: DEMO + "Die Netzentgelte steigen in allen Szenarien, die Höhe hängt vom Ausbaupfad ab.", evidence: "prognose", rationale: "Szenarien beschreiben mögliche Entwicklungen, keine Gewissheiten.", query: "grid costs electricity prices scenario Germany" }),
  ],
  history: [
    { date: "2026-11-28T09:30:00+01:00", version: "1.1", type: "Aktualisierung", description: "Neue Erzeugungszahlen eingebunden.", reason: "Aktuelle Destatis-Veröffentlichung.", editor: "Redaktion (Demo)" },
    { date: "2026-11-25T19:00:00+01:00", version: "1.0", type: "Erstveröffentlichung", description: "Wissenskarte erstellt.", reason: "Thema von 7 der 10 Medien aufgegriffen; Agenturabhängigkeit markiert.", editor: "Redaktion (Demo)" },
  ],
};

export const mindestlohn: Topic = {
  slug: "mindestlohn",
  title: "Mindestlohn: Was die Erhöhung bewirkt",
  category: "wirtschaft",
  tags: ["Arbeit", "Einkommen", "Tarifpolitik"],
  teaser:
    "Die Mindestlohnkommission hat eine weitere Anhebung beschlossen. Die Forschung zu den Folgen früherer Erhöhungen ist umfangreicher, als die Debatte oft vermuten lässt.",
  relevance: "Betrifft Millionen Beschäftigte, vor allem in Gastronomie, Handel und Dienstleistungen – überdurchschnittlich häufig Frauen und Teilzeitkräfte.",
  readingMinutes: 5,
  updatedAt: "2026-11-27T14:00:00+01:00",
  coverage: {
    outletIds: ["m1", "m3", "m4", "m6", "m7", "m8", "m9"],
    articles: { m1: 1, m3: 2, m4: 2, m6: 1, m7: 3, m8: 2, m9: 2 },
    agencyClusters: [{ agency: "Agentur A", outletIds: ["m1", "m8", "m9"], note: "Drei Berichte basieren auf derselben Agenturmeldung zum Kommissionsbeschluss." }],
    firstSeen: "2026-11-26T12:00:00+01:00",
  },
  evidenceNote: { level: "gut-belegt", text: "Wirkungen früherer Erhöhungen vergleichsweise gut erforscht." },
  atAGlance: [
    "Der gesetzliche Mindestlohn gilt in Deutschland seit 2015.",
    "Über die Höhe entscheidet eine unabhängige Kommission aus Gewerkschaften, Arbeitgebern und beratender Wissenschaft.",
    "Die Begleitforschung fand nach der Einführung keine großen negativen Beschäftigungseffekte, wohl aber Lohnzuwächse am unteren Rand.",
    "Ob das auch für stärkere Erhöhungen gilt, ist offen.",
  ],
  whatHappened: [
    para(
      ["Die Mindestlohnkommission hat eine Anhebung in zwei Stufen beschlossen (Demo-Szenario).", "gut-belegt", "ml-dok"],
      ["Die Bundesregierung muss den Beschluss per Verordnung umsetzen.", "gut-belegt", "ml-gesetz"],
    ),
  ],
  whyRelevant: [
    para(["Vom Mindestlohn profitieren besonders Beschäftigte in Branchen mit niedriger Tarifbindung.", "gut-belegt", "ml-destatis"]),
  ],
  science: [
    para(
      ["Die Evaluation der Einführung fand überwiegend keine oder nur geringe negative Effekte auf die Gesamtbeschäftigung.", "gut-belegt", "ml-oa1"],
      ["Gleichzeitig ging die Zahl der Minijobs zurück, teils zugunsten sozialversicherungspflichtiger Stellen.", "begrenzt", "ml-oa1"],
    ),
    para(["Für deutlich höhere Erhöhungsschritte gibt es weniger Erfahrungswerte; internationale Studien kommen zu unterschiedlichen Ergebnissen.", "umstritten", "ml-oa2"]),
  ],
  facts: [
    { label: "Beschäftigte mit Mindestlohn", value: "≈ 6", unit: "Mio.", note: "Demo-Wert. Im Livebetrieb aus der Verdiensterhebung von Destatis.", sourceId: "ml-destatis" },
    { label: "Gesetzlicher Mindestlohn seit", value: "2015", note: "Mindestlohngesetz (MiLoG).", sourceId: "ml-gesetz" },
  ],
  political: [
    { date: "2026-11-26", title: "Beschluss der Mindestlohnkommission (Demo-Platzhalter)", kind: "Beschluss", status: "Umsetzung per Verordnung ausstehend", sourceId: "ml-dok" },
  ],
  perspectivesIntro: "Die Wirkung früherer Erhöhungen ist recht gut untersucht. Strittig ist vor allem, wie weit man darüber hinausgehen kann.",
  perspectives: [
    { id: "p1", label: "Stärker anheben", holders: "u. a. Gewerkschaften, Sozialverbände", summary: "Ein höherer Mindestlohn schütze vor Erwerbsarmut und stärke die Kaufkraft.", arguments: para(["Bisherige Erhöhungen haben Löhne am unteren Rand spürbar angehoben.", "gut-belegt", "ml-oa1"]), support: "gut-belegt" },
    { id: "p2", label: "Kommission entscheiden lassen", holders: "u. a. Arbeitgeberverbände", summary: "Politische Eingriffe gefährdeten die Unabhängigkeit der Kommission und die Tarifautonomie.", arguments: para(["Die Lohnfindung solle Sache der Sozialpartner bleiben.", "meinung"]), support: "meinung" },
  ],
  unknowns: ["Wie Betriebe in strukturschwachen Regionen auf größere Erhöhungsschritte reagieren.", "Wie stark Preise in betroffenen Branchen steigen."],
  sources: [
    source({ id: "ml-gesetz", provider: "Originaldokument", title: "Mindestlohngesetz (MiLoG)", institution: "Bundesministerium der Justiz", author: "Gesetzgeber", date: "2014-08-11", excerpt: DEMO + "Die Höhe des Mindestlohns kann auf Vorschlag einer ständigen Kommission der Tarifpartner durch Rechtsverordnung geändert werden.", url: "https://www.gesetze-im-internet.de/milog/", evidence: "gut-belegt", rationale: "Gesetzestext – maßgebliche Rechtsgrundlage." }),
    source({ id: "ml-dok", provider: "Originaldokument", title: "[Demo] Beschluss der Mindestlohnkommission", institution: "Mindestlohnkommission", author: "Mindestlohnkommission", date: "2026-11-26", excerpt: DEMO + "Die Kommission beschließt eine Anpassung des Mindestlohns in zwei Stufen.", url: "https://www.mindestlohn-kommission.de", evidence: "gut-belegt", rationale: "Primärdokument des zuständigen Gremiums." }),
    source({ id: "ml-destatis", provider: "Destatis", title: "[Demo] Verdiensterhebung – Beschäftigungsverhältnisse im Niedriglohnbereich", institution: "Statistisches Bundesamt", date: "2026-05-15", excerpt: DEMO + "Besonders häufig wurden Mindestlöhne im Gastgewerbe und im Handel gezahlt.", evidence: "gut-belegt", rationale: "Amtliche Stichprobenerhebung mit großer Fallzahl." }),
    source({ id: "ml-oa1", provider: "OpenAlex", title: "[Demo-Platzhalter] Evaluation der Einführung des gesetzlichen Mindestlohns in Deutschland", institution: "Forschungsinstitut (Platzhalter)", date: "2022-03-01", excerpt: DEMO + "Die Beschäftigungseffekte waren insgesamt gering; die Stundenlöhne im unteren Bereich stiegen deutlich.", evidence: "gut-belegt", rationale: "Mehrere unabhängige Evaluationen kommen zu ähnlichen Ergebnissen.", query: "minimum wage Germany employment effects evaluation" }),
    source({ id: "ml-oa2", provider: "OpenAlex", title: "[Demo-Platzhalter] Internationale Metaanalyse zu Mindestlohnerhöhungen", institution: "Fachzeitschrift (Platzhalter)", date: "2024-01-01", excerpt: DEMO + "Die Effekte variieren je nach Höhe der Erhöhung relativ zum Medianlohn.", evidence: "umstritten", rationale: "Metaanalyse zeigt heterogene Ergebnisse; Übertragbarkeit auf Deutschland begrenzt.", query: "minimum wage meta-analysis employment" }),
  ],
  history: [
    { date: "2026-11-27T14:00:00+01:00", version: "1.1", type: "Ergänzung", description: "Abschnitt „Was sagt die Wissenschaft?“ um internationale Metaanalyse ergänzt.", reason: "Leserhinweis: Fehlende Einordnung größerer Erhöhungsschritte.", editor: "Redaktion (Demo)" },
    { date: "2026-11-26T18:00:00+01:00", version: "1.0", type: "Erstveröffentlichung", description: "Wissenskarte erstellt.", reason: "Thema von 7 der 10 Medien aufgegriffen.", editor: "Redaktion (Demo)" },
  ],
};
