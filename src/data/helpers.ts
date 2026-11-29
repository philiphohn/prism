import type {
  Claim,
  EvidenceLevel,
  KnowledgeSource,
  Paragraph,
  SourceKind,
  SourceProvider,
} from "@/lib/types";

/**
 * Hilfsfunktionen zum kompakten Schreiben der Mock-Daten.
 * Eine Aussage wird entweder als reiner Text (verbindender Satz ohne eigene
 * Tatsachenbehauptung) oder als Tupel [Text, Evidenz, ...QuellenIDs] notiert.
 */
export type ClaimInput = string | [string, EvidenceLevel, ...string[]];

let counter = 0;

export function claim(input: ClaimInput): Claim {
  counter += 1;
  if (typeof input === "string") {
    return { id: `c${counter}`, text: input, sources: [] };
  }
  const [text, evidence, ...sources] = input;
  return { id: `c${counter}`, text, evidence, sources };
}

export const para = (...items: ClaimInput[]): Paragraph => items.map(claim);

const KIND: Record<SourceProvider, SourceKind> = {
  OpenAlex: "Wissenschaftliche Publikation",
  Destatis: "Amtliche Statistik",
  "Bundestag-DIP": "Parlamentarisches Dokument",
  Originaldokument: "Originaldokument",
};

/** Such-Links zu den echten Diensten – im Prototyp statt erfundener Dokument-URLs */
export const searchUrl = (provider: SourceProvider, query: string): string => {
  const q = encodeURIComponent(query);
  switch (provider) {
    case "OpenAlex":
      return `https://openalex.org/works?search=${q}`;
    case "Destatis":
      return `https://www-genesis.destatis.de/datenbank/online`;
    case "Bundestag-DIP":
      return `https://dip.bundestag.de/suche?term=${q}`;
    default:
      return `https://www.gesetze-im-internet.de`;
  }
};

const DEFAULT_AUTHOR: Record<SourceProvider, string> = {
  OpenAlex: "Demo-Platzhalter – Autorenschaft wird bei Live-Anbindung aus OpenAlex-Metadaten übernommen",
  Destatis: "Statistisches Bundesamt (Destatis)",
  "Bundestag-DIP": "Deutscher Bundestag",
  Originaldokument: "Herausgebende Institution",
};

export function source(
  s: Omit<KnowledgeSource, "kind" | "author" | "url"> & {
    author?: string;
    url?: string;
    query?: string;
  },
): KnowledgeSource {
  const { query, ...rest } = s;
  return {
    ...rest,
    kind: KIND[s.provider],
    author: s.author ?? DEFAULT_AUTHOR[s.provider],
    url: s.url ?? searchUrl(s.provider, query ?? s.title),
  };
}
