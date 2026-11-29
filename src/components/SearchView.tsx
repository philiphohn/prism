"use client";

import { Search } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { TOPICS } from "@/data/topics";
import { byCoverage } from "@/lib/api";
import { categoryById } from "@/lib/taxonomy";
import type { Topic } from "@/lib/types";
import { KnowledgeCard } from "./KnowledgeCard";

const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

function haystack(t: Topic) {
  return norm([
    t.title, t.teaser, t.relevance, categoryById(t.category).label, ...t.tags, ...t.atAGlance,
    ...t.unknowns, ...t.sources.map((s) => s.title),
  ].join(" "));
}

const SUGGESTIONS = ["Rente", "KI", "Miete", "Klima", "Jugend", "Arbeit", "Bundestag"];

export function SearchView() {
  const params = useSearchParams();
  const router = useRouter();
  const [q, setQ] = useState(params.get("q") ?? "");
  useEffect(() => setQ(params.get("q") ?? ""), [params]);

  const results = useMemo(() => {
    const terms = norm(q).split(/\s+/).filter(Boolean);
    if (!terms.length) return [];
    return TOPICS.filter((t) => { const h = haystack(t); return terms.every((x) => h.includes(x)); }).sort(byCoverage);
  }, [q]);

  const update = (v: string) => {
    setQ(v);
    router.replace(`/suche?q=${encodeURIComponent(v)}`, { scroll: false });
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
      <h1 className="font-serif text-4xl font-semibold">Themen durchsuchen</h1>
      <div className="relative mt-6 max-w-2xl">
        <label htmlFor="q" className="sr-only">Suchbegriff</label>
        <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" aria-hidden="true" />
        <input
          id="q"
          type="search"
          autoFocus
          value={q}
          onChange={(e) => update(e.target.value)}
          placeholder="z. B. Rente, Künstliche Intelligenz, Mietpreisbremse …"
          className="w-full rounded-2xl border border-line bg-surface py-4 pl-12 pr-4 text-lg shadow-sm focus:border-violet-accent focus:outline-none"
        />
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
        <span className="text-muted">Vorschläge:</span>
        {SUGGESTIONS.map((s) => (
          <button key={s} onClick={() => update(s)} className="rounded-full border border-line bg-surface px-3 py-1 text-ink-soft hover:border-ink/30 hover:text-ink">{s}</button>
        ))}
      </div>

      <p className="mt-10 text-sm text-muted" aria-live="polite">
        {q.trim() ? `${results.length} ${results.length === 1 ? "Thema" : "Themen"} für „${q.trim()}“` : "Geben Sie einen Suchbegriff ein."}
      </p>
      {results.length > 0 && (
        <div className="mt-4 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {results.map((t) => <KnowledgeCard key={t.slug} topic={t} />)}
        </div>
      )}
      {q.trim() && results.length === 0 && (
        <div className="mt-4 rounded-2xl border border-dashed border-line p-10 text-center">
          <p className="font-serif text-xl font-semibold">Kein passendes Thema gefunden</p>
          <p className="mx-auto mt-2 max-w-md text-sm text-ink-soft">
            PRISM erstellt Wissenskarten nur zu Themen, die mehrere Nachrichtenquellen aufgreifen. Im Prototyp sind acht Beispielthemen enthalten.
            Im Livebetrieb ist eine semantische Suche (pgvector) vorgesehen.
          </p>
        </div>
      )}
    </div>
  );
}
