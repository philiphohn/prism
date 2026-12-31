import type { CategoryId, Coverage, EvidenceLevel, SourceProvider } from "@/lib/types";

/**
 * Mock-Daten für den internen Redaktionsbereich (Demo).
 * Simuliert, was die Pipeline (Themenerkennung → RAG-Entwurf) der Redaktion vorlegt.
 */

export type ReviewStatus = "offen" | "bestätigt" | "geändert" | "abgelehnt";

export interface DraftClaim {
  id: string;
  section: "Was ist passiert?" | "Warum ist das relevant?" | "Was sagt die Wissenschaft?" | "Zahlen und Fakten" | "Perspektiven";
  text: string;
  aiEvidence: EvidenceLevel;
  /** Konfidenz des Modells, dass die Textstelle die Aussage stützt (0–1) */
  aiSupport: number;
  source: {
    provider: SourceProvider; title: string; excerpt: string;
    /** nur bei echten Entwürfen: wörtliches Zitat, Link und Nummer der Textstelle */
    quote?: string; url?: string; passage?: string;
  } | null;
  /** Hinweis der automatischen Plausibilitätsprüfung */
  flag?: string;
}

export interface SuggestedSource {
  id: string;
  provider: SourceProvider;
  title: string;
  relevance: number;
  reason: string;
}

export interface Candidate {
  id: string;
  title: string;
  category: CategoryId;
  coverage: Coverage;
  articleCount: number;
  keywords: string[];
  suggestedSources: SuggestedSource[];
  draft?: {
    title: string;
    teaser: string;
    relevance: string;
    model: string;
    generatedAt: string;
    claims: DraftClaim[];
  };
}

const DEMO = "Beispielhafte Textstelle (Demo): ";

export const CANDIDATES: Candidate[] = [
  {
    id: "krankenhausreform",
    title: "Krankenhausreform",
    category: "politik",
    articleCount: 31,
    keywords: ["Kliniken", "Versorgung", "Fallpauschalen", "Länder"],
    coverage: {
      outletIds: ["m1", "m2", "m3", "m4", "m6", "m7", "m8", "m9"],
      articles: {},
      agencyClusters: [{ agency: "Agentur A", outletIds: ["m8", "m9"], note: "Gleiche Agenturmeldung." }],
      firstSeen: "2026-11-28T07:00:00+01:00",
    },
    suggestedSources: [
      { id: "ss1", provider: "Bundestag-DIP", title: "[Demo] Gesetzentwurf zur Verbesserung der Versorgungsqualität im Krankenhaus", relevance: 0.94, reason: "Primärdokument zum aktuellen Gesetzgebungsverfahren" },
      { id: "ss2", provider: "Destatis", title: "[Demo] Grunddaten der Krankenhäuser", relevance: 0.88, reason: "Amtliche Zahlen zu Kliniken, Betten und Fällen" },
      { id: "ss3", provider: "OpenAlex", title: "[Demo-Platzhalter] Übersichtsarbeit: Mindestfallzahlen und Behandlungsqualität", relevance: 0.81, reason: "Thema Zentralisierung und Qualität" },
      { id: "ss4", provider: "OpenAlex", title: "[Demo-Platzhalter] Studie: Erreichbarkeit von Kliniken im ländlichen Raum", relevance: 0.67, reason: "Perspektive ländliche Versorgung" },
    ],
    draft: {
      title: "Krankenhausreform: Weniger, aber spezialisiertere Kliniken?",
      teaser: "Bund und Länder ringen um die Neuordnung der Krankenhauslandschaft. Ziel ist mehr Qualität durch Spezialisierung – Kritiker fürchten längere Wege.",
      relevance: "Betrifft die Gesundheitsversorgung aller Menschen in Deutschland, besonders im ländlichen Raum.",
      model: "Open-Weights-Modell (selbst gehostet), RAG v0.3 – Demo",
      generatedAt: "2026-11-29T07:12:00+01:00",
      claims: [
        { id: "d1", section: "Was ist passiert?", text: "Der Bundestag berät über Änderungen an der Krankenhausreform.", aiEvidence: "gut-belegt", aiSupport: 0.93, source: { provider: "Bundestag-DIP", title: "[Demo] Gesetzentwurf zur Verbesserung der Versorgungsqualität im Krankenhaus", excerpt: DEMO + "Der Entwurf sieht Anpassungen bei der Zuweisung von Leistungsgruppen vor." } },
        { id: "d2", section: "Was ist passiert?", text: "Krankenhäuser sollen künftig bestimmten Leistungsgruppen zugeordnet werden.", aiEvidence: "gut-belegt", aiSupport: 0.89, source: { provider: "Bundestag-DIP", title: "[Demo] Gesetzentwurf zur Verbesserung der Versorgungsqualität im Krankenhaus", excerpt: DEMO + "Die Krankenhausplanung erfolgt auf Grundlage bundeseinheitlicher Leistungsgruppen." } },
        { id: "d3", section: "Zahlen und Fakten", text: "Die Zahl der Krankenhäuser ist in den vergangenen zwei Jahrzehnten gesunken.", aiEvidence: "gut-belegt", aiSupport: 0.91, source: { provider: "Destatis", title: "[Demo] Grunddaten der Krankenhäuser", excerpt: DEMO + "Die Zahl der Krankenhäuser ging gegenüber dem Jahr 2000 zurück." } },
        { id: "d4", section: "Was sagt die Wissenschaft?", text: "Studien zeigen für einige komplexe Eingriffe bessere Ergebnisse in Kliniken mit höheren Fallzahlen.", aiEvidence: "gut-belegt", aiSupport: 0.72, source: { provider: "OpenAlex", title: "[Demo-Platzhalter] Übersichtsarbeit: Mindestfallzahlen und Behandlungsqualität", excerpt: DEMO + "Für mehrere komplexe Eingriffe zeigte sich ein Zusammenhang zwischen Fallzahl und Behandlungsergebnis; für andere Eingriffe war die Evidenz uneinheitlich." }, flag: "Textstelle stützt die Aussage nur teilweise („uneinheitlich“). Evidenzstatus prüfen." },
        { id: "d5", section: "Was sagt die Wissenschaft?", text: "Die Reform wird die Wartezeiten für Operationen deutlich verkürzen.", aiEvidence: "prognose", aiSupport: 0.31, source: { provider: "OpenAlex", title: "[Demo-Platzhalter] Studie: Erreichbarkeit von Kliniken im ländlichen Raum", excerpt: DEMO + "Die durchschnittliche Fahrzeit zur nächsten Klinik mit Grundversorgung variiert regional deutlich." }, flag: "Geringe Übereinstimmung: Die Textstelle behandelt Fahrzeiten, nicht Wartezeiten. Mögliche Fehlzuordnung durch das Modell." },
        { id: "d6", section: "Perspektiven", text: "Kommunale Spitzenverbände kritisieren, dass Kliniken im ländlichen Raum schließen könnten.", aiEvidence: "meinung", aiSupport: 0.84, source: { provider: "Bundestag-DIP", title: "[Demo] Stellungnahmen in der Ausschussanhörung", excerpt: DEMO + "Die Sachverständigen der kommunalen Spitzenverbände warnten vor Versorgungslücken." } },
        { id: "d7", section: "Warum ist das relevant?", text: "Die meisten Menschen bevorzugen eine wohnortnahe Klinik.", aiEvidence: "begrenzt", aiSupport: 0, source: null, flag: "Kein Beleg gefunden. Nach den PRISM-Regeln darf diese Aussage ohne Quelle nicht veröffentlicht werden." },
      ],
    },
  },
  {
    id: "schienennetz",
    title: "Sanierung des Schienennetzes",
    category: "wirtschaft",
    articleCount: 18,
    keywords: ["Bahn", "Infrastruktur", "Investitionen", "Verspätungen"],
    coverage: {
      outletIds: ["m1", "m3", "m6", "m7", "m9", "m10"],
      articles: {},
      agencyClusters: [],
      firstSeen: "2026-11-27T09:00:00+01:00",
    },
    suggestedSources: [
      { id: "ss1", provider: "Destatis", title: "[Demo] Eisenbahnverkehr – Fahrgäste und Verkehrsleistung", relevance: 0.86, reason: "Nutzung der Bahn" },
      { id: "ss2", provider: "Bundestag-DIP", title: "[Demo] Haushaltsausschuss: Mittel für die Schieneninfrastruktur", relevance: 0.83, reason: "Finanzierung" },
      { id: "ss3", provider: "OpenAlex", title: "[Demo-Platzhalter] Studie zu Investitionsstau in Verkehrsinfrastruktur", relevance: 0.74, reason: "Hintergrund" },
    ],
    draft: {
      title: "Schienennetz: Warum die Sanierung so lange dauert",
      teaser: "Viele Strecken werden in den kommenden Jahren generalsaniert. Das soll die Pünktlichkeit verbessern, bedeutet aber zunächst lange Sperrungen.",
      relevance: "Betrifft Pendlerinnen und Pendler, den Güterverkehr und die Klimaziele im Verkehrssektor.",
      model: "Open-Weights-Modell (selbst gehostet), RAG v0.3 – Demo",
      generatedAt: "2026-11-29T06:40:00+01:00",
      claims: [
        { id: "e1", section: "Was ist passiert?", text: "Für mehrere stark befahrene Korridore sind Generalsanierungen mit Vollsperrungen geplant.", aiEvidence: "gut-belegt", aiSupport: 0.88, source: { provider: "Bundestag-DIP", title: "[Demo] Antwort der Bundesregierung zur Generalsanierung", excerpt: DEMO + "Für die Korridore ist eine Generalsanierung unter Vollsperrung vorgesehen." } },
        { id: "e2", section: "Zahlen und Fakten", text: "Die Zahl der Fahrgäste im Eisenbahnverkehr ist gegenüber dem Vorjahr gestiegen.", aiEvidence: "gut-belegt", aiSupport: 0.9, source: { provider: "Destatis", title: "[Demo] Eisenbahnverkehr – Fahrgäste und Verkehrsleistung", excerpt: DEMO + "Im Eisenbahnverkehr wurden mehr Fahrgäste befördert als im Vorjahr." } },
        { id: "e3", section: "Was sagt die Wissenschaft?", text: "Unterlassene Instandhaltung führt langfristig zu höheren Gesamtkosten.", aiEvidence: "begrenzt", aiSupport: 0.69, source: { provider: "OpenAlex", title: "[Demo-Platzhalter] Studie zu Investitionsstau in Verkehrsinfrastruktur", excerpt: DEMO + "Verzögerte Erhaltungsinvestitionen erhöhen die Lebenszykluskosten der Infrastruktur." } },
        { id: "e4", section: "Perspektiven", text: "Fahrgastverbände fordern bessere Ersatzverkehre während der Sperrungen.", aiEvidence: "meinung", aiSupport: 0.8, source: { provider: "Bundestag-DIP", title: "[Demo] Anhörung im Verkehrsausschuss", excerpt: DEMO + "Der Fahrgastverband forderte verbindliche Standards für den Schienenersatzverkehr." } },
      ],
    },
  },
  {
    id: "grundsteuer",
    title: "Grundsteuer: Neue Bescheide",
    category: "wirtschaft",
    articleCount: 9,
    keywords: ["Steuern", "Kommunen", "Wohnen"],
    coverage: { outletIds: ["m3", "m7", "m8", "m9", "m10"], articles: {}, agencyClusters: [{ agency: "Agentur A", outletIds: ["m8", "m9"], note: "" }], firstSeen: "2026-11-28T15:00:00+01:00" },
    suggestedSources: [
      { id: "ss1", provider: "Originaldokument", title: "Grundsteuergesetz (GrStG)", relevance: 0.9, reason: "Rechtsgrundlage" },
      { id: "ss2", provider: "Destatis", title: "[Demo] Realsteuervergleich – Hebesätze", relevance: 0.82, reason: "Kommunale Hebesätze" },
    ],
  },
  {
    id: "hitzeschutz",
    title: "Hitzeschutz in Städten",
    category: "wissenschaft",
    articleCount: 5,
    keywords: ["Klimaanpassung", "Gesundheit", "Stadtplanung"],
    coverage: { outletIds: ["m2", "m5", "m10"], articles: {}, agencyClusters: [], firstSeen: "2026-11-26T10:00:00+01:00" },
    suggestedSources: [
      { id: "ss1", provider: "OpenAlex", title: "[Demo-Platzhalter] Übersicht: Hitzebedingte Sterblichkeit in Europa", relevance: 0.85, reason: "Gesundheitsfolgen" },
    ],
  },
];

/** Schwellenwert: Ab dieser Medienabdeckung wird ein Thema der Redaktion vorgeschlagen */
export const THRESHOLD = 5;
