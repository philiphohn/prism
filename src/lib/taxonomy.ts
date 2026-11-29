import type { CategoryId, EvidenceLevel, SourceProvider } from "./types";

export interface CategoryMeta {
  id: CategoryId;
  label: string;
  description: string;
  /** Tailwind-Klassen auf Basis der prismatischen Farbtokens (globals.css) */
  tone: {
    soft: string; // Hintergrund
    ink: string; // Text
    ring: string; // Rahmen
    dot: string; // Akzent / Segment
  };
}

export const CATEGORIES: CategoryMeta[] = [
  {
    id: "politik",
    label: "Politik",
    description:
      "Gesetzgebung, Regierungshandeln und parlamentarische Debatten – eingeordnet mit Originaldokumenten aus dem Bundestag.",
    tone: { soft: "bg-violet-soft", ink: "text-violet-ink", ring: "border-violet-line", dot: "bg-violet-accent" },
  },
  {
    id: "gesellschaft",
    label: "Gesellschaft",
    description:
      "Wie wir zusammenleben: Bevölkerung, Familie, Bildung, Teilhabe – mit amtlichen Statistiken und sozialwissenschaftlicher Forschung.",
    tone: { soft: "bg-rose-soft", ink: "text-rose-ink", ring: "border-rose-line", dot: "bg-rose-accent" },
  },
  {
    id: "wirtschaft",
    label: "Wirtschaft",
    description:
      "Löhne, Preise, Wohnen und Arbeitsmarkt – verständlich erklärt und mit überprüfbaren Zahlen belegt.",
    tone: { soft: "bg-amber-soft", ink: "text-amber-ink", ring: "border-amber-line", dot: "bg-amber-accent" },
  },
  {
    id: "wissenschaft",
    label: "Wissenschaft",
    description:
      "Was Forschung tatsächlich zeigt – und wo sie an Grenzen stößt. Mit Studien aus offenen Wissenschaftsdatenbanken.",
    tone: { soft: "bg-mint-soft", ink: "text-mint-ink", ring: "border-mint-line", dot: "bg-mint-accent" },
  },
  {
    id: "technologie",
    label: "Technologie",
    description:
      "Digitalisierung, KI und neue Technik – nüchtern betrachtet zwischen Erwartung, Prognose und Beleg.",
    tone: { soft: "bg-sky-soft", ink: "text-sky-ink", ring: "border-sky-line", dot: "bg-sky-accent" },
  },
];

export const categoryById = (id: CategoryId): CategoryMeta =>
  CATEGORIES.find((c) => c.id === id)!;

export interface EvidenceMeta {
  id: EvidenceLevel;
  label: string;
  short: string;
  description: string;
  classes: string; // Badge
  dot: string;
  /** Symbol – damit die Unterscheidung nicht nur über Farbe erfolgt */
  symbol: "check" | "half" | "split" | "arrow" | "quote";
}

export const EVIDENCE: Record<EvidenceLevel, EvidenceMeta> = {
  "gut-belegt": {
    id: "gut-belegt",
    label: "Gut belegt",
    short: "Belegt",
    description:
      "Mehrere unabhängige, methodisch belastbare Quellen kommen zum selben Ergebnis, z. B. amtliche Statistik oder systematische Übersichtsarbeiten.",
    classes: "bg-ev-good-soft text-ev-good border-ev-good/25",
    dot: "bg-ev-good",
    symbol: "check",
  },
  begrenzt: {
    id: "begrenzt",
    label: "Begrenzte Evidenz",
    short: "Begrenzt",
    description:
      "Es gibt Hinweise, aber wenige oder methodisch eingeschränkte Studien, kleine Stichproben oder nur Korrelationen.",
    classes: "bg-ev-limited-soft text-ev-limited border-ev-limited/25",
    dot: "bg-ev-limited",
    symbol: "half",
  },
  umstritten: {
    id: "umstritten",
    label: "Umstritten",
    short: "Umstritten",
    description:
      "Seriöse Quellen kommen zu unterschiedlichen Ergebnissen oder Interpretationen. Die Debatte ist wissenschaftlich offen.",
    classes: "bg-ev-contested-soft text-ev-contested border-ev-contested/25",
    dot: "bg-ev-contested",
    symbol: "split",
  },
  prognose: {
    id: "prognose",
    label: "Prognose",
    short: "Prognose",
    description:
      "Aussage über die Zukunft auf Basis von Modellen oder Annahmen. Ändern sich die Annahmen, ändert sich das Ergebnis.",
    classes: "bg-ev-forecast-soft text-ev-forecast border-ev-forecast/25",
    dot: "bg-ev-forecast",
    symbol: "arrow",
  },
  meinung: {
    id: "meinung",
    label: "Meinungsäußerung",
    short: "Meinung",
    description:
      "Bewertung, Forderung oder Position einer Person oder Organisation. Sie wird wiedergegeben, nicht als Tatsache dargestellt.",
    classes: "bg-ev-opinion-soft text-ev-opinion border-ev-opinion/25",
    dot: "bg-ev-opinion",
    symbol: "quote",
  },
};

export const EVIDENCE_ORDER: EvidenceLevel[] = [
  "gut-belegt",
  "begrenzt",
  "umstritten",
  "prognose",
  "meinung",
];

export const PROVIDERS: Record<
  SourceProvider,
  { label: string; description: string; url: string; classes: string }
> = {
  OpenAlex: {
    label: "OpenAlex",
    description: "Offener Katalog wissenschaftlicher Publikationen (Forschung).",
    url: "https://openalex.org",
    classes: "bg-mint-soft text-mint-ink",
  },
  Destatis: {
    label: "Destatis",
    description: "Statistisches Bundesamt – amtliche Statistiken.",
    url: "https://www.destatis.de",
    classes: "bg-amber-soft text-amber-ink",
  },
  "Bundestag-DIP": {
    label: "Bundestag-DIP",
    description: "Dokumentations- und Informationssystem für Parlamentsmaterialien.",
    url: "https://dip.bundestag.de",
    classes: "bg-violet-soft text-violet-ink",
  },
  Originaldokument: {
    label: "Originaldokument",
    description: "Ergänzende Primärquellen, z. B. Berichte von Behörden oder Gesetzestexte.",
    url: "https://www.gesetze-im-internet.de",
    classes: "bg-sky-soft text-sky-ink",
  },
};
