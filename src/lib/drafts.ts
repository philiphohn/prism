/**
 * Entwürfe für Wissenskarten (Ebene 3) aus ingest/prism_ingest/drafts.py.
 *
 * Grundlage sind nur Fachquellen (Bundestag-DIP, OpenAlex), keine Medientexte. Jeder Entwurf
 * ist ungeprüft. Mit PRISM_DATABASE_URL aus der Tabelle prism_drafts, sonst lokal aus
 * ingest/data/drafts/<id>.json.
 */
import { readFile } from "node:fs/promises";
import path from "node:path";
import type { DraftClaim } from "@/data/editorial";
import { database } from "./radar";

export interface LiveDraftSource {
  id: string;
  provider: "Bundestag-DIP" | "OpenAlex";
  title: string;
  url: string;
  date: string | null;
  kind: string | null;
  /** Urheber: Fraktion, Ausschuss, Bundesregierung oder Autorinnen und Fachzeitschrift */
  detail: string | null;
  attribution?: string;
  /** Hält das Modell die Quelle für passend? */
  fits: boolean;
  reason: string;
}

export interface LiveDraft {
  topicId: string;
  label: string;
  generatedAt: string;
  model: string;
  title: string;
  teaser: string;
  relevance: string;
  claims: DraftClaim[];
  openQuestions: string[];
  sources: LiveDraftSource[];
  /** Zahl der Textstellen, die das Modell bekommen hat */
  passages: number;
}

export const DRAFT_DIR = path.join(process.cwd(), "ingest", "data", "drafts");

export async function loadDraft(topicId: string): Promise<LiveDraft | null> {
  if (!/^[0-9a-f]{10}$/.test(topicId)) return null;
  const sql = database();
  if (sql) {
    try {
      const rows = await sql<{ data: string }[]>`SELECT data FROM prism_drafts WHERE topic_id = ${topicId}`;
      return rows[0] ? (JSON.parse(rows[0].data) as LiveDraft) : null;
    } catch (e) {
      if ((e as { code?: string }).code === "42P01") return null; // Tabelle existiert noch nicht
      throw e;
    }
  }
  try {
    return JSON.parse(await readFile(path.join(DRAFT_DIR, `${topicId}.json`), "utf-8")) as LiveDraft;
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw e;
  }
}
