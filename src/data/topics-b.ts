import type { Topic } from "@/lib/types";
import { para, source } from "./helpers";

const DEMO = "Beispielhafte Textstelle (Demo, kein Originalzitat): ";

export const mietpreise: Topic = {
  slug: "mietpreise",
  title: "Mietpreise: Warum Wohnen in Städten teurer wird",
  category: "wirtschaft",
  tags: ["Wohnen", "Stadtentwicklung", "Mietrecht"],
  teaser:
    "Die Angebotsmieten in Großstädten steigen weiter. Ursachen sind vor allem ein knappes Angebot und hohe Baukosten – über die richtigen Gegenmittel wird intensiv gestritten.",
  relevance: "Rund die Hälfte der Haushalte in Deutschland wohnt zur Miete – in Großstädten deutlich mehr.",
  readingMinutes: 6,
  updatedAt: "2026-11-28T12:20:00+01:00",
  coverage: {
    outletIds: ["m1", "m4", "m6", "m7", "m8", "m9"],
    articles: { m1: 1, m4: 2, m6: 2, m7: 3, m8: 1, m9: 4 },
    agencyClusters: [],
    firstSeen: "2026-11-23T08:00:00+01:00",
  },
  evidenceNote: { level: "begrenzt", text: "Preisentwicklung gut belegt; Wirkung der Mietpreisbremse begrenzt erforscht." },
  atAGlance: [
    "Neu angebotene Wohnungen sind in vielen Großstädten deutlich teurer als bestehende Mietverträge.",
    "Gebaut wird weniger, als nach den meisten Bedarfsschätzungen nötig wäre.",
    "Die Mietpreisbremse wurde verlängert; ihre Wirkung ist wissenschaftlich nur teilweise belegt.",
    "Bestandsmieten steigen langsamer als Angebotsmieten – wer umzieht, zahlt meist deutlich mehr.",
  ],
  whatHappened: [
    para(
      ["Neue Daten zeigen, dass die Mieten bei Neuvermietungen in den Großstädten erneut gestiegen sind.", "gut-belegt", "mi-destatis"],
      ["Die Zahl der Baugenehmigungen für Wohnungen liegt weiterhin unter dem Niveau früherer Jahre.", "gut-belegt", "mi-destatis2"],
    ),
  ],
  whyRelevant: [
    para(
      ["Haushalte mit geringem Einkommen geben einen besonders hohen Anteil ihres Einkommens für Wohnen aus.", "gut-belegt", "mi-destatis"],
      " Steigende Mieten beeinflussen, wer in welchen Stadtteilen leben kann.",
    ),
  ],
  science: [
    para(
      ["Studien zur Mietpreisbremse finden einen dämpfenden Effekt auf regulierte Mieten, aber auch Hinweise auf Ausweichreaktionen im nicht regulierten Segment.", "umstritten", "mi-oa1"],
      ["Dass ein zusätzliches Wohnungsangebot den Preisanstieg dämpft, ist in der Forschung weitgehend Konsens.", "gut-belegt", "mi-oa2"],
    ),
  ],
  facts: [
    {
      label: "Mietpreisindex (Nettokaltmiete)",
      value: "+2,2",
      unit: "% ggü. Vorjahr",
      note: "Demo-Wert. Im Livebetrieb aus dem Verbraucherpreisindex von Destatis.",
      sourceId: "mi-destatis",
      series: [
        { label: "2022", value: 1.8 },
        { label: "2023", value: 2.0 },
        { label: "2024", value: 2.1 },
        { label: "2025", value: 2.2 },
      ],
    },
    { label: "Baugenehmigungen Wohnungen", value: "≈ 215.000", note: "Demo-Wert.", sourceId: "mi-destatis2" },
  ],
  political: [
    { date: "2026-06-30", title: "Verlängerung der Mietpreisbremse (Demo-Platzhalter)", kind: "Beschluss", status: "In Kraft", sourceId: "mi-dip" },
  ],
  perspectivesIntro: "Fast alle Beteiligten sind sich einig, dass mehr Wohnraum nötig ist. Uneinig ist man über den Weg dorthin und über Eingriffe in den Markt.",
  perspectives: [
    { id: "p1", label: "Mieterschutz stärken", holders: "u. a. Mietervereine, Sozialverbände", summary: "Regulierung schütze Bestandsmieter vor Verdrängung.", arguments: para(["Regulierte Mieten steigen langsamer.", "begrenzt", "mi-oa1"]), support: "begrenzt" },
    { id: "p2", label: "Mehr bauen", holders: "u. a. Bauwirtschaft, Teile der Ökonomie", summary: "Nur zusätzliches Angebot senke den Preisdruck nachhaltig; Regulierung schrecke Investitionen ab.", arguments: para(["Zusätzlicher Wohnraum dämpft Preise.", "gut-belegt", "mi-oa2"], ["Regulierung verringere die Bautätigkeit.", "umstritten", "mi-oa1"]), support: "gut-belegt" },
  ],
  unknowns: ["Wie sich Zinsen und Baukosten in den nächsten Jahren entwickeln.", "Wie viele Wohnungen tatsächlich fehlen – Schätzungen unterscheiden sich je nach Methode."],
  sources: [
    source({ id: "mi-destatis", provider: "Destatis", title: "[Demo] Verbraucherpreisindex – Wohnungsmieten", institution: "Statistisches Bundesamt", date: "2026-11-15", excerpt: DEMO + "Die Nettokaltmieten erhöhten sich gegenüber dem Vorjahresmonat.", evidence: "gut-belegt", rationale: "Amtliche Preisstatistik; misst allerdings überwiegend Bestandsmieten." }),
    source({ id: "mi-destatis2", provider: "Destatis", title: "[Demo] Baugenehmigungen für Wohnungen", institution: "Statistisches Bundesamt", date: "2026-11-18", excerpt: DEMO + "Die Zahl der genehmigten Wohnungen lag unter dem Vorjahreswert.", evidence: "gut-belegt", rationale: "Amtliche Vollerhebung der Bauaufsichtsbehörden." }),
    source({ id: "mi-dip", provider: "Bundestag-DIP", title: "[Demo] Gesetz zur Verlängerung der Mietpreisbremse", institution: "Deutscher Bundestag", date: "2026-06-30", excerpt: DEMO + "Die Regelungen über die zulässige Miethöhe bei Mietbeginn werden verlängert.", evidence: "gut-belegt", rationale: "Primärdokument des Gesetzgebungsverfahrens.", query: "Mietpreisbremse Verlängerung" }),
    source({ id: "mi-bgb", provider: "Originaldokument", title: "§ 556d BGB – Zulässige Miete bei Mietbeginn", institution: "Bundesministerium der Justiz", author: "Gesetzgeber", date: "2026-01-01", excerpt: DEMO + "Die Miete darf zu Beginn des Mietverhältnisses die ortsübliche Vergleichsmiete höchstens um 10 Prozent übersteigen.", url: "https://www.gesetze-im-internet.de/bgb/__556d.html", evidence: "gut-belegt", rationale: "Gesetzestext." }),
    source({ id: "mi-oa1", provider: "OpenAlex", title: "[Demo-Platzhalter] Empirische Evaluation der Mietpreisbremse", institution: "Wirtschaftsforschungsinstitut (Platzhalter)", date: "2023-05-01", excerpt: DEMO + "Die Regulierung dämpfte die Mieten in regulierten Wohnungen, gleichzeitig stiegen die Mieten in nicht regulierten Segmenten.", evidence: "umstritten", rationale: "Mehrere Studien mit teils abweichenden Ergebnissen.", query: "rent control Germany Mietpreisbremse evaluation" }),
    source({ id: "mi-oa2", provider: "OpenAlex", title: "[Demo-Platzhalter] Übersicht: Wohnungsangebot und Mietpreisentwicklung", institution: "Fachzeitschrift (Platzhalter)", date: "2024-09-01", excerpt: DEMO + "Ein höheres Wohnungsangebot geht mit geringeren Mietsteigerungen einher.", evidence: "gut-belegt", rationale: "Breiter Konsens in der Literatur.", query: "housing supply rents review" }),
  ],
  history: [
    { date: "2026-11-28T12:20:00+01:00", version: "1.1", type: "Aktualisierung", description: "Baugenehmigungszahlen ergänzt.", reason: "Neue Destatis-Veröffentlichung.", editor: "Redaktion (Demo)" },
    { date: "2026-11-23T17:00:00+01:00", version: "1.0", type: "Erstveröffentlichung", description: "Wissenskarte erstellt.", reason: "Thema von 5 der 10 Medien aufgegriffen.", editor: "Redaktion (Demo)" },
  ],
};

export const sozialeMedien: Topic = {
  slug: "soziale-medien-jugendliche",
  title: "Soziale Medien und die psychische Gesundheit Jugendlicher",
  category: "wissenschaft",
  tags: ["Jugend", "Gesundheit", "Plattformregulierung"],
  teaser:
    "Mehrere Länder diskutieren Altersgrenzen für soziale Netzwerke. Die Forschung zeigt Zusammenhänge mit psychischen Belastungen – ob soziale Medien die Ursache sind, ist aber umstritten.",
  relevance: "Fast alle Jugendlichen nutzen soziale Medien täglich. Die Frage betrifft Familien, Schulen und die Regulierung großer Plattformen.",
  readingMinutes: 7,
  updatedAt: "2026-11-27T10:45:00+01:00",
  coverage: {
    outletIds: ["m1", "m2", "m4", "m5", "m8", "m10"],
    articles: { m1: 1, m2: 2, m4: 1, m5: 2, m8: 3, m10: 4 },
    agencyClusters: [],
    firstSeen: "2026-11-21T10:00:00+01:00",
  },
  evidenceNote: { level: "umstritten", text: "Zusammenhänge belegt, Ursache-Wirkung wissenschaftlich umstritten." },
  atAGlance: [
    "Viele Studien finden einen Zusammenhang zwischen intensiver Nutzung und psychischen Belastungen.",
    "Die gemessenen Effekte sind im Durchschnitt klein, können für einzelne Gruppen aber größer sein.",
    "Ob soziale Medien Belastungen verursachen oder belastete Jugendliche sie anders nutzen, ist nicht abschließend geklärt.",
    "Der Digital Services Act der EU verpflichtet große Plattformen zu Maßnahmen zum Schutz Minderjähriger.",
  ],
  whatHappened: [
    para(
      ["Eine Debatte über Altersgrenzen für soziale Netzwerke hat auch Deutschland erreicht (Demo-Szenario).", "meinung"],
      ["Im Bundestag wurde dazu eine Kleine Anfrage gestellt.", "gut-belegt", "s-dip"],
    ),
  ],
  whyRelevant: [
    para(["Große Plattformen müssen nach EU-Recht systemische Risiken für Minderjährige bewerten und mindern.", "gut-belegt", "s-dsa"], " Wie das umgesetzt wird, beeinflusst den Alltag von Millionen Jugendlichen."),
  ],
  science: [
    para(
      ["Metaanalysen finden überwiegend kleine, statistisch signifikante Zusammenhänge zwischen Nutzungsdauer und depressiven Symptomen.", "begrenzt", "s-oa1"],
      ["Ob daraus eine Ursache-Wirkungs-Beziehung folgt, ist in der Forschung umstritten.", "umstritten", "s-oa1", "s-oa2"],
    ),
    para(["Hinweise deuten darauf hin, dass die Art der Nutzung – etwa sozialer Vergleich – wichtiger sein könnte als die reine Dauer.", "begrenzt", "s-oa2"]),
  ],
  facts: [
    { label: "Jugendliche mit täglicher Nutzung", value: "> 90", unit: "%", note: "Demo-Wert. Im Livebetrieb aus amtlichen bzw. repräsentativen Erhebungen.", sourceId: "s-destatis" },
  ],
  political: [
    { date: "2026-11-10", title: "Kleine Anfrage zu Altersgrenzen in sozialen Netzwerken (Demo-Platzhalter)", kind: "Kleine Anfrage", status: "Antwort ausstehend", sourceId: "s-dip" },
    { date: "2022-10-27", title: "Digital Services Act (EU) veröffentlicht", kind: "Beschluss", status: "In Kraft", sourceId: "s-dsa" },
  ],
  perspectivesIntro: "Hier ist die wissenschaftliche Lage tatsächlich offen. Wir zeigen deshalb die zentralen Forschungspositionen gleichrangig.",
  perspectives: [
    { id: "p1", label: "Ursächlicher Faktor", holders: "u. a. Teile der Psychologie, Elternverbände", summary: "Der zeitliche Zusammenfall von Smartphone-Verbreitung und steigenden Belastungen spreche für einen kausalen Effekt.", arguments: para(["Einzelne experimentelle Studien finden Verbesserungen nach Nutzungsreduktion.", "begrenzt", "s-oa2"]), support: "umstritten" },
    { id: "p2", label: "Kleiner, komplexer Effekt", holders: "u. a. Teile der Psychologie und Kommunikationswissenschaft", summary: "Die Effekte seien klein und von vielen anderen Faktoren überlagert; Pauschalverbote griffen zu kurz.", arguments: para(["Die durchschnittlichen Effektgrößen sind klein.", "begrenzt", "s-oa1"]), support: "umstritten" },
  ],
  unknowns: ["Langfristige Effekte über mehrere Jahre sind kaum untersucht.", "Ob Altersgrenzen technisch durchsetzbar sind und wirken, ist offen."],
  sources: [
    source({ id: "s-dsa", provider: "Originaldokument", title: "Verordnung (EU) 2022/2065 – Digital Services Act", institution: "Europäische Union", author: "Europäisches Parlament und Rat", date: "2022-10-27", excerpt: DEMO + "Anbieter von Online-Plattformen, die für Minderjährige zugänglich sind, ergreifen geeignete Maßnahmen für ein hohes Maß an Privatsphäre und Sicherheit.", url: "https://eur-lex.europa.eu/eli/reg/2022/2065/oj", evidence: "gut-belegt", rationale: "Rechtsverbindlicher Text." }),
    source({ id: "s-dip", provider: "Bundestag-DIP", title: "[Demo] Kleine Anfrage zu Altersgrenzen in sozialen Netzwerken", institution: "Deutscher Bundestag", date: "2026-11-10", excerpt: DEMO + "Wir fragen die Bundesregierung, welche Erkenntnisse ihr zu den Auswirkungen sozialer Medien auf Minderjährige vorliegen.", evidence: "gut-belegt", rationale: "Belegt den parlamentarischen Vorgang, nicht inhaltliche Aussagen.", query: "soziale Netzwerke Altersgrenze" }),
    source({ id: "s-destatis", provider: "Destatis", title: "[Demo] Private Nutzung von Informations- und Kommunikationstechnologien", institution: "Statistisches Bundesamt", date: "2026-04-01", excerpt: DEMO + "Nahezu alle Jugendlichen nutzten das Internet täglich.", evidence: "gut-belegt", rationale: "Amtliche Haushaltsbefragung." }),
    source({ id: "s-oa1", provider: "OpenAlex", title: "[Demo-Platzhalter] Metaanalyse: Nutzung sozialer Medien und depressive Symptome bei Jugendlichen", institution: "Fachzeitschrift (Platzhalter)", date: "2024-02-01", excerpt: DEMO + "Über alle Studien hinweg zeigte sich ein kleiner positiver Zusammenhang.", evidence: "begrenzt", rationale: "Metaanalyse vieler Studien, aber überwiegend Querschnittsdaten – keine Kausalität.", query: "social media use adolescents depression meta-analysis" }),
    source({ id: "s-oa2", provider: "OpenAlex", title: "[Demo-Platzhalter] Experimentelle Studie zur Reduktion der Nutzungszeit", institution: "Universität (Platzhalter)", date: "2025-01-01", excerpt: DEMO + "Teilnehmende mit reduzierter Nutzung berichteten von leicht verbessertem Wohlbefinden.", evidence: "begrenzt", rationale: "Experimentelles Design, aber kleine Stichprobe und kurzer Zeitraum.", query: "social media reduction experiment wellbeing" }),
  ],
  history: [
    { date: "2026-11-27T10:45:00+01:00", version: "1.1", type: "Neubewertung", description: "Gesamtbewertung von „Begrenzte Evidenz“ auf „Umstritten“ geändert.", reason: "Die Kausalitätsfrage wird in der Forschung kontrovers diskutiert; das sollte sichtbarer werden.", editor: "Redaktion (Demo)" },
    { date: "2026-11-21T16:00:00+01:00", version: "1.0", type: "Erstveröffentlichung", description: "Wissenskarte erstellt.", reason: "Thema von 5 der 10 Medien aufgegriffen.", editor: "Redaktion (Demo)" },
  ],
};

export const demografie: Topic = {
  slug: "demografischer-wandel",
  title: "Demografischer Wandel: Eine Gesellschaft wird älter",
  category: "gesellschaft",
  tags: ["Bevölkerung", "Fachkräfte", "Pflege"],
  teaser:
    "Die Babyboomer-Jahrgänge gehen in den Ruhestand. Das verändert Arbeitsmarkt, Pflege und Sozialsysteme – und ist eine der am besten vorhersehbaren Entwicklungen überhaupt.",
  relevance: "Die Altersstruktur prägt Renten, Gesundheitsversorgung, Fachkräftebedarf und das Leben in ländlichen Regionen.",
  readingMinutes: 5,
  updatedAt: "2026-11-26T15:30:00+01:00",
  coverage: {
    outletIds: ["m2", "m3", "m5", "m7", "m9"],
    articles: { m2: 1, m3: 1, m5: 2, m7: 2, m9: 2 },
    agencyClusters: [],
    firstSeen: "2026-11-22T09:00:00+01:00",
  },
  evidenceNote: { level: "gut-belegt", text: "Altersstruktur sehr gut belegt; Vorausberechnungen mit Varianten." },
  atAGlance: [
    "Die geburtenstarken Jahrgänge der 1950er- und 1960er-Jahre erreichen das Rentenalter.",
    "Die Zahl der Menschen im Erwerbsalter wird ohne Zuwanderung deutlich sinken.",
    "Bevölkerungsvorausberechnungen arbeiten mit mehreren Varianten, weil Geburten, Lebenserwartung und Zuwanderung unsicher sind.",
  ],
  whatHappened: [
    para(["Eine neue Bevölkerungsvorausberechnung zeigt, wie sich die Altersstruktur bis Mitte des Jahrhunderts verändern könnte (Demo-Szenario).", "prognose", "d-destatis"]),
  ],
  whyRelevant: [
    para(["Mit der Alterung steigt die Zahl pflegebedürftiger Menschen.", "gut-belegt", "d-destatis2"], " Gleichzeitig fehlen Fachkräfte – auch in der Pflege selbst."),
  ],
  science: [
    para(["Die Bevölkerungsforschung zeigt, dass Zuwanderung die Alterung abmildern, aber nicht umkehren kann.", "gut-belegt", "d-oa1"]),
  ],
  facts: [
    {
      label: "Anteil der Bevölkerung ab 65 Jahren",
      value: "23",
      unit: "%",
      note: "Demo-Wert. Im Livebetrieb aus der Bevölkerungsstatistik von Destatis.",
      sourceId: "d-destatis",
      series: [
        { label: "1990", value: 15 },
        { label: "2000", value: 17 },
        { label: "2010", value: 21 },
        { label: "2025", value: 23 },
      ],
    },
    { label: "Pflegebedürftige", value: "≈ 5,7", unit: "Mio.", note: "Demo-Wert.", sourceId: "d-destatis2" },
  ],
  political: [
    { date: "2026-09-20", title: "Bericht der Bundesregierung zur Demografiestrategie (Demo-Platzhalter)", kind: "Antrag", status: "Unterrichtung", sourceId: "d-dip" },
  ],
  perspectivesIntro: "Die demografische Entwicklung selbst ist kaum umstritten. Unterschiedlich bewertet werden die richtigen Antworten darauf.",
  perspectives: [
    { id: "p1", label: "Zuwanderung erleichtern", holders: "u. a. Wirtschaftsverbände, Teile der Politik", summary: "Gezielte Fachkräfteeinwanderung sei nötig, um den Arbeitsmarkt zu stabilisieren.", arguments: para(["Zuwanderung mildert die Alterung ab.", "gut-belegt", "d-oa1"]), support: "gut-belegt" },
    { id: "p2", label: "Inländisches Potenzial heben", holders: "u. a. Gewerkschaften, Teile der Politik", summary: "Bessere Kinderbetreuung und flexible Übergänge in den Ruhestand könnten mehr Menschen in Arbeit bringen.", arguments: para(["Die Erwerbsbeteiligung von Frauen in Teilzeit sei ein ungenutztes Potenzial.", "meinung"]), support: "meinung" },
  ],
  unknowns: ["Wie sich die Geburtenrate entwickelt.", "Wie hoch die Nettozuwanderung in den kommenden Jahrzehnten ausfällt."],
  sources: [
    source({ id: "d-destatis", provider: "Destatis", title: "[Demo] Koordinierte Bevölkerungsvorausberechnung", institution: "Statistisches Bundesamt", date: "2026-11-20", excerpt: DEMO + "In allen Varianten steigt die Zahl der Menschen im Rentenalter bis Mitte der 2030er-Jahre.", evidence: "prognose", rationale: "Vorausberechnung mit dokumentierten Annahmen und mehreren Varianten – ausdrücklich keine Vorhersage." }),
    source({ id: "d-destatis2", provider: "Destatis", title: "[Demo] Pflegestatistik", institution: "Statistisches Bundesamt", date: "2025-12-15", excerpt: DEMO + "Die Zahl der Pflegebedürftigen hat weiter zugenommen.", evidence: "gut-belegt", rationale: "Amtliche Vollerhebung." }),
    source({ id: "d-dip", provider: "Bundestag-DIP", title: "[Demo] Unterrichtung durch die Bundesregierung – Demografiebericht", institution: "Deutscher Bundestag", date: "2026-09-20", excerpt: DEMO + "Die Bundesregierung legt ihre Maßnahmen zur Gestaltung des demografischen Wandels dar.", evidence: "gut-belegt", rationale: "Primärdokument.", query: "Demografiestrategie Unterrichtung" }),
    source({ id: "d-oa1", provider: "OpenAlex", title: "[Demo-Platzhalter] Studie: Migration und Altersstruktur in alternden Gesellschaften", institution: "Bevölkerungsforschungsinstitut (Platzhalter)", date: "2023-08-01", excerpt: DEMO + "Realistische Zuwanderungsniveaus verlangsamen die Alterung, kehren sie jedoch nicht um.", evidence: "gut-belegt", rationale: "Bestätigt durch zahlreiche demografische Modelle.", query: "replacement migration population ageing" }),
  ],
  history: [
    { date: "2026-11-26T15:30:00+01:00", version: "1.0", type: "Erstveröffentlichung", description: "Wissenskarte erstellt.", reason: "Neue Bevölkerungsvorausberechnung; Thema von 5 der 10 Medien aufgegriffen.", editor: "Redaktion (Demo)" },
  ],
};

export const elektromobilitaet: Topic = {
  slug: "elektromobilitaet",
  title: "Elektromobilität: Wo Deutschland beim E-Auto steht",
  category: "technologie",
  tags: ["Verkehr", "Klima", "Industrie"],
  teaser:
    "Die Neuzulassungen von E-Autos schwanken stark mit den politischen Rahmenbedingungen. Für die Klimabilanz sprechen viele Studien – Ladeinfrastruktur und Preise bleiben Hürden.",
  relevance: "Betrifft Klimaziele, eine Schlüsselindustrie mit vielen Arbeitsplätzen und die Mobilität von Millionen Menschen.",
  readingMinutes: 5,
  updatedAt: "2026-11-25T11:10:00+01:00",
  coverage: {
    outletIds: ["m3", "m6", "m7", "m8", "m10"],
    articles: { m3: 2, m6: 2, m7: 5, m8: 1, m10: 1 },
    agencyClusters: [{ agency: "Agentur C", outletIds: ["m3", "m7"], note: "Beide Berichte zitieren dieselbe Agenturmeldung zu Zulassungszahlen." }],
    firstSeen: "2026-11-24T08:00:00+01:00",
  },
  evidenceNote: { level: "gut-belegt", text: "Klimabilanz gut belegt; Marktentwicklung prognoseabhängig." },
  atAGlance: [
    "Über den gesamten Lebenszyklus verursachen E-Autos in den meisten Studien weniger Treibhausgase als Verbrenner.",
    "Der Vorteil hängt vom Strommix und der Batterieproduktion ab.",
    "Die Zahl öffentlicher Ladepunkte wächst, ist regional aber sehr ungleich verteilt.",
  ],
  whatHappened: [
    para(["Aktuelle Zulassungszahlen zeigen einen Anstieg der Neuzulassungen batterieelektrischer Pkw (Demo-Szenario).", "gut-belegt", "em-dok"]),
  ],
  whyRelevant: [
    para(["Der Verkehrssektor hat seine Emissionen in den vergangenen Jahrzehnten kaum gesenkt.", "gut-belegt", "em-destatis"]),
  ],
  science: [
    para(
      ["Lebenszyklusanalysen kommen überwiegend zu dem Ergebnis, dass E-Autos klimafreundlicher sind als vergleichbare Verbrenner.", "gut-belegt", "em-oa1"],
      ["Wie groß der Vorteil ist, hängt stark von Annahmen zu Strommix und Batteriegröße ab.", "begrenzt", "em-oa1"],
    ),
  ],
  facts: [
    { label: "Anteil E-Autos an Neuzulassungen", value: "19", unit: "%", note: "Demo-Wert. Im Livebetrieb aus Daten des Kraftfahrt-Bundesamts.", sourceId: "em-dok", series: [{ label: "2021", value: 14 }, { label: "2022", value: 18 }, { label: "2023", value: 18 }, { label: "2024", value: 14 }, { label: "2025", value: 19 }] },
  ],
  political: [
    { date: "2026-10-15", title: "Antrag zur Förderung der Ladeinfrastruktur (Demo-Platzhalter)", kind: "Antrag", status: "Im Ausschuss", sourceId: "em-dip" },
  ],
  perspectivesIntro: "Dass E-Autos über ihre Lebensdauer klimafreundlicher sind, ist gut belegt. Gegenteilige Behauptungen sind wissenschaftlich deutlich schwächer gestützt.",
  perspectives: [
    { id: "p1", label: "Förderung ausbauen", holders: "u. a. Umweltverbände, Teile der Industrie", summary: "Kaufanreize und Ladeinfrastruktur seien entscheidend für den Hochlauf.", arguments: para(["Fördermaßnahmen sollten verlässlich und langfristig sein.", "meinung"]), support: "meinung" },
    { id: "p2", label: "Technologieoffenheit", holders: "u. a. Teile der Politik und Zulieferindustrie", summary: "Neben E-Autos sollten auch synthetische Kraftstoffe gefördert werden.", arguments: para(["Synthetische Kraftstoffe sind für Pkw energetisch deutlich weniger effizient.", "gut-belegt", "em-oa2"]), support: "begrenzt", weightNote: "Die Forderung ist eine legitime politische Position. Die Effizienz-Nachteile synthetischer Kraftstoffe im Pkw sind jedoch gut belegt." },
  ],
  unknowns: ["Wie schnell Batteriepreise weiter sinken.", "Wie sich Recycling und Rohstoffversorgung entwickeln."],
  sources: [
    source({ id: "em-dok", provider: "Originaldokument", title: "[Demo] Monatliche Neuzulassungsstatistik", institution: "Kraftfahrt-Bundesamt", author: "Kraftfahrt-Bundesamt", date: "2026-11-05", excerpt: DEMO + "Der Anteil batterieelektrischer Pkw an den Neuzulassungen stieg im Vergleich zum Vorjahresmonat.", url: "https://www.kba.de", evidence: "gut-belegt", rationale: "Amtliche Registerdaten." }),
    source({ id: "em-destatis", provider: "Destatis", title: "[Demo] Umweltökonomische Gesamtrechnungen – Emissionen nach Sektoren", institution: "Statistisches Bundesamt", date: "2026-07-01", excerpt: DEMO + "Die Emissionen im Verkehr lagen nahezu auf dem Niveau von 1990.", evidence: "gut-belegt", rationale: "Amtliche Gesamtrechnung." }),
    source({ id: "em-dip", provider: "Bundestag-DIP", title: "[Demo] Antrag zur Ladeinfrastruktur", institution: "Deutscher Bundestag", date: "2026-10-15", excerpt: DEMO + "Der Bundestag wolle die Bundesregierung auffordern, den Ausbau von Schnellladepunkten zu beschleunigen.", evidence: "meinung", rationale: "Politische Forderung.", query: "Ladeinfrastruktur Antrag" }),
    source({ id: "em-oa1", provider: "OpenAlex", title: "[Demo-Platzhalter] Vergleichende Lebenszyklusanalyse von Pkw-Antrieben", institution: "Forschungsinstitut (Platzhalter)", date: "2024-07-01", excerpt: DEMO + "Batterieelektrische Fahrzeuge weisen in allen betrachteten Regionen geringere Lebenszyklusemissionen auf.", evidence: "gut-belegt", rationale: "Bestätigt durch eine Vielzahl unabhängiger Analysen.", query: "life cycle assessment battery electric vehicles comparison" }),
    source({ id: "em-oa2", provider: "OpenAlex", title: "[Demo-Platzhalter] Wirkungsgrade von Antriebs- und Kraftstoffpfaden", institution: "Fachzeitschrift (Platzhalter)", date: "2023-03-01", excerpt: DEMO + "Der Gesamtwirkungsgrad der direkten Stromnutzung liegt deutlich über dem synthetischer Kraftstoffe.", evidence: "gut-belegt", rationale: "Physikalisch begründet und vielfach bestätigt.", query: "efficiency e-fuels battery electric vehicles" }),
  ],
  history: [
    { date: "2026-11-25T11:10:00+01:00", version: "1.0", type: "Erstveröffentlichung", description: "Wissenskarte erstellt.", reason: "Thema von 5 der 10 Medien aufgegriffen; Agenturabhängigkeit markiert.", editor: "Redaktion (Demo)" },
  ],
};
