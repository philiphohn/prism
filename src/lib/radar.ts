/**
 * Live-Themenradar (Ebene 1): Ergebnis des Feed-Abrufs aus ingest/.
 *
 * Mit PRISM_DATABASE_URL (Supabase/PostgreSQL, z. B. auf Vercel) wird der letzte
 * Export aus der Tabelle prism_radar gelesen, sonst lokal ingest/data/radar.json.
 * Der Export enthält keine Überschriften oder Teaser der Medien, sondern nur
 * automatisch gebildete Themenbezeichnungen, Zeitstempel und Links.
 */
import { readFile } from "node:fs/promises";
import path from "node:path";
import postgres from "postgres";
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

/** Ebene 2: automatisch gefundener Vorschlag für eine Fachquelle (ungeprüft) */
export interface RadarSource {
  provider: "Bundestag-DIP" | "OpenAlex";
  title: string;
  url: string;
  /** ISO-Datum (DIP) oder Jahr (OpenAlex) */
  date: string | null;
  kind: string;
  detail: string | null;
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
  /** Artikel je Medium vor dem Kürzen der Liste für die Anzeige */
  articleCounts?: Record<string, number>;
  labelTerms?: string[];
  /** nur für die Themen mit der höchsten Medienabdeckung */
  knowledge?: { sources: RadarSource[]; queries: Record<string, string> };
  /** Ebene 3: Es liegt ein ungeprüfter KI-Entwurf vor */
  draft?: { id: string; generatedAt: string; model: string; claims: number };
}

export interface RadarData {
  generatedAt: string;
  windowHours: number;
  userAgent: string;
  /** semantic: Bündelung auch über Bedeutungsvektoren (fehlt in älteren Exporten) */
  stats: { items: number; topics: number; sources: number; semantic?: boolean };
  outlets: RadarOutlet[];
  topics: RadarTopic[];
}

export const RADAR_FILE = process.env.PRISM_RADAR_FILE ?? path.join(process.cwd(), "ingest", "data", "radar.json");

let client: postgres.Sql | null = null;

export function database(): postgres.Sql | null {
  const url = process.env.PRISM_DATABASE_URL;
  if (!url) return null;
  const local = /@(localhost|127\.0\.0\.1)[:/]/.test(url);
  // Transaction Pooler von Supabase (Port 6543): keine Prepared Statements, eine Verbindung je Funktion
  client ??= postgres(url, { prepare: false, max: 1, idle_timeout: 20, connect_timeout: 10, ssl: local ? false : "require" });
  return client;
}

/** Liest den letzten Export; null, solange noch kein Abruf gelaufen ist. */
export async function loadRadar(): Promise<RadarData | null> {
  const sql = database();
  if (sql) {
    try {
      const rows = await sql<{ data: string }[]>`SELECT data FROM prism_radar WHERE id = 1`;
      return rows[0] ? (JSON.parse(rows[0].data) as RadarData) : null;
    } catch (e) {
      if ((e as { code?: string }).code === "42P01") return null; // Tabelle existiert noch nicht
      throw e;
    }
  }
  try {
    return JSON.parse(await readFile(RADAR_FILE, "utf-8")) as RadarData;
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw e;
  }
}
