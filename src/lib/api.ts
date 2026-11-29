/**
 * Datenzugriffsschicht.
 *
 * Im Prototyp werden Mock-Daten zurückgegeben. Für die spätere Anbindung an
 * das FastAPI-Backend genügt es, PRISM_API_URL zu setzen – die Signaturen
 * entsprechen den geplanten REST-Endpunkten:
 *
 *   GET /api/v1/topics                → Topic[]
 *   GET /api/v1/topics/{slug}         → Topic
 *   GET /api/v1/topics?category=...   → Topic[]
 *   GET /api/v1/outlets               → NewsOutlet[]
 */
import { NEWS_OUTLETS } from "@/config/news-sources";
import { TOPICS } from "@/data/topics";
import type { CategoryId, NewsOutlet, Topic } from "./types";

const API_URL = process.env.PRISM_API_URL;

async function fetchJson<T>(path: string): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, { next: { revalidate: 300 } });
  if (!res.ok) throw new Error(`API-Fehler ${res.status} bei ${path}`);
  return res.json() as Promise<T>;
}

/** Sortierung nach Medienabdeckung (gleiches Gewicht je Quelle), dann Aktualität */
export const byCoverage = (a: Topic, b: Topic) =>
  b.coverage.outletIds.length - a.coverage.outletIds.length ||
  b.updatedAt.localeCompare(a.updatedAt);

export async function getTopics(category?: CategoryId): Promise<Topic[]> {
  if (API_URL) return fetchJson(`/api/v1/topics${category ? `?category=${category}` : ""}`);
  return TOPICS.filter((t) => !category || t.category === category).sort(byCoverage);
}

export async function getTopic(slug: string): Promise<Topic | undefined> {
  if (API_URL) return fetchJson(`/api/v1/topics/${slug}`);
  return TOPICS.find((t) => t.slug === slug);
}

export async function getOutlets(): Promise<NewsOutlet[]> {
  if (API_URL) return fetchJson(`/api/v1/outlets`);
  return NEWS_OUTLETS;
}
