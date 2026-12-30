import type { Metadata } from "next";
import Link from "next/link";
import { Radio } from "lucide-react";
import { LiveRadar } from "@/components/editorial/LiveRadar";
import { loadRadar, type RadarTopic } from "@/lib/radar";

export const metadata: Metadata = {
  title: "Live-Themenradar",
  robots: { index: false },
};

// Bei jedem Aufruf neu lesen, damit neue Abrufe ohne Neustart sichtbar werden
export const dynamic = "force-dynamic";

/** Mehr Themen braucht die Ansicht nicht; der Rest sind meist Einzelfunde zweier Medien. */
const MAX_TOPICS = 120;
/** Links je Medium und Thema; hält die Seite klein */
const MAX_LINKS_PER_OUTLET = 4;
/** Drei ausgefallene 15-Minuten-Takte: Der Abruf läuft nicht (siehe ingest/supabase-takt.sql) */
const STALE_MINUTES = 45;

function trimArticles(t: RadarTopic): RadarTopic {
  const counts: Record<string, number> = {};
  const articles = t.articles.filter((a) => (counts[a.sourceId] = (counts[a.sourceId] ?? 0) + 1) <= MAX_LINKS_PER_OUTLET);
  return { ...t, articles, articleCounts: counts };
}

export default async function LiveRadarPage() {
  const data = await loadRadar();

  if (!data) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <p className="eyebrow flex items-center gap-2"><Radio className="h-3.5 w-3.5" aria-hidden="true" /> Interner Bereich · Live-Daten</p>
        <h1 className="mt-2 font-serif text-4xl font-semibold">Live-Themenradar</h1>
        <p className="mt-4 text-ink-soft">Es liegen noch keine abgerufenen Daten vor. Einmalig einrichten und abrufen:</p>
        <pre className="mt-4 overflow-x-auto rounded-xl bg-ink p-4 text-sm text-white">
{`npm run ingest:setup
npm run ingest -- poll     # einmal abrufen
npm run ingest -- run      # oder im Dauerbetrieb`}
        </pre>
        <p className="mt-4 text-sm text-muted">
          Details stehen in <code>ingest/README.md</code>. <Link href="/redaktion" className="underline">Zur Redaktion (Demo)</Link>
        </p>
      </div>
    );
  }

  const topics = data.topics.filter((t) => t.coverage.outletIds.length >= 2).slice(0, MAX_TOPICS).map(trimArticles);
  const stale = Date.now() - Date.parse(data.generatedAt) > STALE_MINUTES * 60_000;
  return <LiveRadar data={{ ...data, topics }} stale={stale} />;
}
