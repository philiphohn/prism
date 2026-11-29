import type { NewsOutlet } from "@/lib/types";

/**
 * Ebene 1 – Themenidentifikation
 *
 * KONFIGURIERBAR: Die endgültige Auswahl der zehn Nachrichtenquellen ist
 * noch offen. Im Prototyp werden neutrale Platzhalter („Medium 1–10“)
 * verwendet, die jeweils ein Medienprofil repräsentieren. Für den Livebetrieb
 * werden hier Name, Feed-URL und Begründung der realen Quelle eingetragen.
 *
 * Gewichtung im Prototyp: Jede Quelle zählt gleich (weight = 1).
 */
export const NEWS_OUTLETS: NewsOutlet[] = [
  {
    id: "m1",
    name: "Medium 1",
    type: "Öffentlich-rechtliches Nachrichtenangebot",
    reach: "bundesweit",
    format: "TV & Online",
    weight: 1,
    rationale:
      "Hohe Reichweite über alle Altersgruppen; Programmauftrag zur ausgewogenen Berichterstattung; gilt als Leitmedium für die Nachrichtenagenda.",
    agencies: ["Agentur A", "Agentur B"],
  },
  {
    id: "m2",
    name: "Medium 2",
    type: "Öffentlich-rechtlicher Hörfunk",
    reach: "bundesweit",
    format: "Radio & Online",
    weight: 1,
    rationale:
      "Ausführliche Hintergrund- und Interviewformate; ergänzt die Fernsehberichterstattung um vertiefende Einordnung.",
    agencies: ["Agentur A"],
  },
  {
    id: "m3",
    name: "Medium 3",
    type: "Überregionale Tageszeitung (bürgerlich-konservativ)",
    reach: "bundesweit",
    format: "Print & Online",
    weight: 1,
    rationale:
      "Bildet ein bürgerlich-konservatives Spektrum ab; starke Wirtschafts- und Feuilletonberichterstattung.",
    agencies: ["Agentur A", "Agentur C"],
  },
  {
    id: "m4",
    name: "Medium 4",
    type: "Überregionale Tageszeitung (linksliberal)",
    reach: "bundesweit",
    format: "Print & Online",
    weight: 1,
    rationale:
      "Bildet ein linksliberales Spektrum ab; ausgeprägter investigativer Schwerpunkt.",
    agencies: ["Agentur A", "Agentur B"],
  },
  {
    id: "m5",
    name: "Medium 5",
    type: "Wochenzeitung",
    reach: "bundesweit",
    format: "Print & Online",
    weight: 1,
    rationale:
      "Längere Analyseformate; greift Themen oft mit zeitlichem Abstand und größerer Tiefe auf.",
    agencies: ["Agentur A"],
  },
  {
    id: "m6",
    name: "Medium 6",
    type: "Nachrichtenmagazin",
    reach: "bundesweit",
    format: "Print & Online",
    weight: 1,
    rationale:
      "Hohe Online-Reichweite; setzt häufig eigene Themen durch Recherchen.",
    agencies: ["Agentur A", "Agentur B"],
  },
  {
    id: "m7",
    name: "Medium 7",
    type: "Wirtschafts- und Finanzzeitung",
    reach: "bundesweit",
    format: "Print & Online",
    weight: 1,
    rationale:
      "Ergänzt die Auswahl um eine wirtschaftliche Perspektive mit Fokus auf Unternehmen, Märkte und Arbeitswelt.",
    agencies: ["Agentur A", "Agentur C"],
  },
  {
    id: "m8",
    name: "Medium 8",
    type: "Reichweitenstarkes Boulevardmedium",
    reach: "bundesweit",
    format: "Print & Online",
    weight: 1,
    rationale:
      "Bildet ab, welche Themen ein breites Publikum erreichen – auch jenseits der klassischen Qualitätspresse.",
    agencies: ["Agentur A"],
  },
  {
    id: "m9",
    name: "Medium 9",
    type: "Regionalzeitungsverbund",
    reach: "regional",
    format: "Print & Online",
    weight: 1,
    rationale:
      "Bringt eine regionale Perspektive ein und erfasst Themen, die vor Ort relevant sind, bevor sie bundesweit diskutiert werden.",
    agencies: ["Agentur A", "Agentur B"],
  },
  {
    id: "m10",
    name: "Medium 10",
    type: "Digitales Nachrichtenmedium",
    reach: "bundesweit",
    format: "Online & Newsletter",
    weight: 1,
    rationale:
      "Erreicht jüngere, überwiegend digital informierte Zielgruppen; erweitert die Auswahl um neue Erzählformen.",
    agencies: ["Agentur B"],
  },
];

export const outletById = (id: string) => NEWS_OUTLETS.find((o) => o.id === id);

export const TOTAL_WEIGHT = NEWS_OUTLETS.reduce((s, o) => s + o.weight, 0);
