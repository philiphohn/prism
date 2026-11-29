/**
 * Zentrales Datenmodell des PRISM-Prototyps.
 *
 * Die Typen sind bewusst so geschnitten, dass sie später 1:1 von einer
 * REST-API (FastAPI) geliefert werden können. Jede Aussage (Claim) verweist
 * auf konkrete Quellen, trägt einen Evidenzstatus und ist versionierbar.
 */

export type CategoryId =
  | "politik"
  | "gesellschaft"
  | "wirtschaft"
  | "wissenschaft"
  | "technologie";

export type EvidenceLevel =
  | "gut-belegt"
  | "begrenzt"
  | "umstritten"
  | "prognose"
  | "meinung";

/** Ebene 2 – wissensbasierte Einordnung */
export type SourceProvider =
  | "OpenAlex"
  | "Destatis"
  | "Bundestag-DIP"
  | "Originaldokument";

export type SourceKind =
  | "Wissenschaftliche Publikation"
  | "Amtliche Statistik"
  | "Parlamentarisches Dokument"
  | "Originaldokument";

/** Ebene 1 – Themenidentifikation */
export interface NewsOutlet {
  id: string;
  name: string;
  /** Beschreibung des Medientyps, z. B. „Öffentlich-rechtlicher Rundfunk“ */
  type: string;
  reach: "bundesweit" | "regional";
  format: string;
  /** Gewicht in der Medienabdeckung (Prototyp: alle 1) */
  weight: number;
  rationale: string;
  /** Agenturen, deren Meldungen das Medium regelmäßig übernimmt */
  agencies: string[];
}

export interface KnowledgeSource {
  id: string;
  title: string;
  provider: SourceProvider;
  kind: SourceKind;
  institution: string;
  author: string;
  date: string; // ISO
  /** Konkrete Textstelle (im Prototyp: als Demo gekennzeichnete Paraphrase) */
  excerpt: string;
  /** Link zum Originaldokument bzw. im Prototyp zur Suche beim Anbieter */
  url: string;
  evidence: EvidenceLevel;
  rationale: string;
}

export interface Claim {
  id: string;
  text: string;
  /** IDs der Quellen; leer = verbindender Text ohne eigene Tatsachenbehauptung */
  sources: string[];
  evidence?: EvidenceLevel;
}

export type Paragraph = Claim[];

export interface FactFigure {
  label: string;
  value: string;
  unit?: string;
  note: string;
  sourceId: string;
  /** optionale Mini-Zeitreihe für eine Sparkline */
  series?: { label: string; value: number }[];
}

export interface PoliticalItem {
  date: string;
  title: string;
  kind: "Gesetzentwurf" | "Plenardebatte" | "Beschluss" | "Kleine Anfrage" | "Ausschuss" | "Antrag";
  status: string;
  sourceId: string;
}

export interface Perspective {
  id: string;
  label: string;
  holders: string;
  summary: string;
  arguments: Claim[];
  /** Wie stark ist diese Position durch Evidenz gestützt? */
  support: EvidenceLevel;
  /** Hinweis zur Gewichtung – keine künstliche Gleichgewichtung */
  weightNote?: string;
}

export interface ChangeEntry {
  date: string; // ISO inkl. Uhrzeit
  version: string;
  type: "Erstveröffentlichung" | "Aktualisierung" | "Korrektur" | "Ergänzung" | "Neubewertung";
  description: string;
  reason: string;
  editor: string;
}

export interface Coverage {
  /** IDs der Medien, die berichtet haben (jede Quelle max. einmal gezählt) */
  outletIds: string[];
  /** Anzahl Artikel je Medium (nur Information, nicht Teil der Gewichtung) */
  articles: Record<string, number>;
  /** Medien, deren Berichte auf derselben Agenturmeldung beruhen */
  agencyClusters: { agency: string; outletIds: string[]; note: string }[];
  firstSeen: string;
}

export interface Topic {
  slug: string;
  title: string;
  category: CategoryId;
  tags: string[];
  teaser: string;
  relevance: string;
  readingMinutes: number;
  updatedAt: string;
  coverage: Coverage;
  evidenceNote: { level: EvidenceLevel; text: string };
  atAGlance: string[];
  whatHappened: Paragraph[];
  whyRelevant: Paragraph[];
  science: Paragraph[];
  facts: FactFigure[];
  political: PoliticalItem[];
  perspectivesIntro: string;
  perspectives: Perspective[];
  unknowns: string[];
  sources: KnowledgeSource[];
  history: ChangeEntry[];
}
