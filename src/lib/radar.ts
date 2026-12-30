/**
 * Live-Themenradar (Ebene 1): Ergebnis des Feed-Abrufs aus ingest/.
 *
 * Die Datei radar.json wird von `npm run ingest -- poll` (oder `run`) erzeugt.
 * Sie enthält keine Überschriften oder Teaser der Medien, sondern nur
 * automatisch gebildete Themenbezeichnungen, Zeitstempel und Links.
 */
import { readFile } from "node:fs/promises";
import path from "node:path";
import type { CategoryId, Coverage } from "./types";

export interface RadarOutlet {
  id: string;
  name: string;
  /** „kern“ zählt zur Medienabdeckung, „test“ dient nur zum Erproben */
  group: "kern" | "test";
  kind: string;
  spectrum: string;
  owner: string;
  llmAllowed: boolean;
  note: string;
  status: {
    lastFetch: string | null;
    ok: boolean;
    errors: string[];
    itemsInWindow: number;
    targets: number;
  } | null;
}

export interface RadarArticle {
  sourceId: string;
  url: string;
  ts: string;
  agency: string | null;
}

export interface RadarTopic {
  id: string;
  label: string;
  terms: string[];
  category: CategoryId | null;
  /** Bereich außerhalb der PRISM-Kategorien, z. B. „sport“ */
  offTopic: string | null;
  firstSeen: string;
  lastSeen: string;
  articleCount: number;
  coverage: Coverage;
  testOutletIds: string[];
  articles: RadarArticle[];
}

export interface RadarData {
  generatedAt: string;
  windowHours: number;
  userAgent: string;
  stats: { items: number; topics: number; sources: number };
  outlets: RadarOutlet[];
  topics: RadarTopic[];
}

export const RADAR_FILE = process.env.PRISM_RADAR_FILE ?? path.join(process.cwd(), "ingest", "data", "radar.json");

/** Liest radar.json; null, solange noch kein Abruf gelaufen ist. */
export async function loadRadar(): Promise<RadarData | null> {
  try {
    return JSON.parse(await readFile(RADAR_FILE, "utf-8")) as RadarData;
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw e;
  }
}
