"use client";

import { Newspaper, RotateCcw, SlidersHorizontal } from "lucide-react";
import { useMemo, useState } from "react";
import { NEWS_OUTLETS } from "@/config/news-sources";
import { TOPICS } from "@/data/topics";
import { categoryById } from "@/lib/taxonomy";
import { cn } from "@/lib/format";

/**
 * Interaktive Darstellung der zehn Nachrichtenquellen.
 * Nutzer:innen können die Gewichtung testweise verändern und sehen sofort,
 * wie sich die Rangfolge der Themen dadurch verschieben würde.
 */
export function OutletExplorer() {
  const [selected, setSelected] = useState(NEWS_OUTLETS[0].id);
  const [weights, setWeights] = useState<Record<string, number>>(
    Object.fromEntries(NEWS_OUTLETS.map((o) => [o.id, o.weight])),
  );
  const [ignoreAgency, setIgnoreAgency] = useState(false);

  const total = Object.values(weights).reduce((a, b) => a + b, 0) || 1;
  const outlet = NEWS_OUTLETS.find((o) => o.id === selected)!;
  const modified = NEWS_OUTLETS.some((o) => weights[o.id] !== o.weight) || ignoreAgency;

  const ranking = useMemo(() => {
    const score = (slug: string, custom: boolean) => {
      const t = TOPICS.find((x) => x.slug === slug)!;
      const agency = new Set(t.coverage.agencyClusters.flatMap((c) => c.outletIds));
      if (!custom) return t.coverage.outletIds.length / NEWS_OUTLETS.length;
      // Agenturcluster zählen optional nur einmal (stärkste Stimme des Clusters)
      let s = 0;
      const clusterSeen = new Set<string>();
      for (const id of t.coverage.outletIds) {
        const cluster = t.coverage.agencyClusters.find((c) => c.outletIds.includes(id));
        if (ignoreAgency && cluster && agency.has(id)) {
          if (clusterSeen.has(cluster.agency)) continue;
          clusterSeen.add(cluster.agency);
        }
        s += weights[id];
      }
      return s / total;
    };
    const base = [...TOPICS].sort((a, b) => score(b.slug, false) - score(a.slug, false)).map((t) => t.slug);
    return [...TOPICS]
      .map((t) => ({ t, s: score(t.slug, true), before: base.indexOf(t.slug) }))
      .sort((a, b) => b.s - a.s)
      .map((x, i) => ({ ...x, delta: x.before - i }));
  }, [weights, ignoreAgency, total]);

  const topicsOf = TOPICS.filter((t) => t.coverage.outletIds.includes(selected));

  return (
    <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr]">
      {/* Liste & Detail */}
      <div className="card overflow-hidden">
        <div className="grid sm:grid-cols-[240px_1fr]">
          <ul className="border-b border-line-soft sm:border-b-0 sm:border-r" role="listbox" aria-label="Nachrichtenquellen">
            {NEWS_OUTLETS.map((o) => {
              const share = (weights[o.id] / total) * 100;
              return (
                <li key={o.id}>
                  <button
                    role="option"
                    aria-selected={selected === o.id}
                    onClick={() => setSelected(o.id)}
                    className={cn("flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm transition-colors", selected === o.id ? "bg-violet-soft" : "hover:bg-paper")}
                  >
                    <Newspaper className={cn("h-4 w-4 shrink-0", selected === o.id ? "text-violet-ink" : "text-muted")} aria-hidden="true" />
                    <span className="flex-1 font-medium">{o.name}</span>
                    <span className="font-mono text-xs text-muted">{share.toFixed(0)} %</span>
                  </button>
                </li>
              );
            })}
          </ul>
          <div className="p-5 sm:p-6">
            <p className="eyebrow">{outlet.reach === "regional" ? "Regional" : "Bundesweit"} · {outlet.format}</p>
            <h3 className="mt-1 font-serif text-2xl font-semibold">{outlet.name}</h3>
            <p className="text-sm text-ink-soft">{outlet.type}</p>

            <h4 className="mt-5 text-sm font-semibold">Warum ausgewählt?</h4>
            <p className="mt-1 text-sm leading-relaxed text-ink-soft">{outlet.rationale}</p>

            <div className="mt-5 grid grid-cols-2 gap-3 text-sm">
              <div className="rounded-xl bg-paper p-3">
                <div className="text-xs text-muted">Gewicht</div>
                <div className="font-serif text-xl font-semibold">{weights[outlet.id].toFixed(1)}</div>
                <div className="text-xs text-muted">Anteil {((weights[outlet.id] / total) * 100).toFixed(0)} %</div>
              </div>
              <div className="rounded-xl bg-paper p-3">
                <div className="text-xs text-muted">Übernimmt Meldungen von</div>
                <div className="mt-1 text-sm font-medium">{outlet.agencies.join(", ")}</div>
              </div>
            </div>

            <h4 className="mt-5 text-sm font-semibold">Berichtet aktuell über</h4>
            <ul className="mt-2 flex flex-wrap gap-1.5">
              {topicsOf.map((t) => {
                const c = categoryById(t.category);
                return (
                  <li key={t.slug} className={cn("rounded-full px-2.5 py-0.5 text-xs", c.tone.soft, c.tone.ink)}>{t.title.split(":")[0]}</li>
                );
              })}
            </ul>
            <p className="mt-4 text-xs text-muted">Platzhalter – die endgültige Auswahl der Quellen ist konfigurierbar (<code className="rounded bg-paper px-1">src/config/news-sources.ts</code>).</p>
          </div>
        </div>
      </div>

      {/* Gewichtungs-Simulator */}
      <div className="card p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="eyebrow flex items-center gap-1.5"><SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" /> Gewichtung ausprobieren</p>
            <h3 className="mt-1 font-serif text-xl font-semibold">Was wäre, wenn …?</h3>
          </div>
          {modified && (
            <button
              onClick={() => { setWeights(Object.fromEntries(NEWS_OUTLETS.map((o) => [o.id, o.weight]))); setIgnoreAgency(false); }}
              className="inline-flex items-center gap-1.5 rounded-full border border-line px-3 py-1 text-xs hover:bg-paper"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" /> Zurücksetzen
            </button>
          )}
        </div>
        <p className="mt-2 text-sm text-ink-soft">
          Verändern Sie das Gewicht von <strong>{outlet.name}</strong> und sehen Sie, wie sich die Rangfolge der Themen verschiebt. So wird sichtbar, dass jede Gewichtung eine Entscheidung ist.
        </p>
        <label htmlFor="weight" className="mt-4 flex items-center justify-between text-sm font-medium">
          Gewicht {outlet.name} <span className="font-mono">{weights[outlet.id].toFixed(1)}</span>
        </label>
        <input
          id="weight"
          type="range"
          min={0}
          max={3}
          step={0.5}
          value={weights[outlet.id]}
          onChange={(e) => setWeights((w) => ({ ...w, [outlet.id]: Number(e.target.value) }))}
          className="mt-2 w-full accent-violet-ink"
        />
        <label className="mt-4 flex cursor-pointer items-start gap-2.5 text-sm">
          <input type="checkbox" checked={ignoreAgency} onChange={(e) => setIgnoreAgency(e.target.checked)} className="mt-0.5 accent-violet-ink" />
          <span>Berichte, die auf derselben Agenturmeldung beruhen, nur einmal zählen</span>
        </label>

        <ol className="mt-5 space-y-1.5">
          {ranking.map(({ t, s, delta }, i) => {
            const c = categoryById(t.category);
            return (
              <li key={t.slug} className="flex items-center gap-3 text-sm">
                <span className="w-4 text-right font-mono text-xs text-muted">{i + 1}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate">{t.title.split(":")[0]}</span>
                  <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-line-soft">
                    <span className={cn("block h-full rounded-full transition-all duration-500", c.tone.dot)} style={{ width: `${s * 100}%` }} />
                  </span>
                </span>
                <span className="w-10 text-right font-mono text-xs">{Math.round(s * 100)} %</span>
                <span className={cn("w-8 text-right text-xs", delta > 0 ? "text-ev-good" : delta < 0 ? "text-ev-contested" : "text-muted")}>
                  {delta > 0 ? `▲${delta}` : delta < 0 ? `▼${-delta}` : "–"}
                </span>
              </li>
            );
          })}
        </ol>
        <p className="mt-4 text-xs text-muted">Im Prototyp gilt: alle Quellen Gewicht 1,0, Agenturmeldungen werden markiert, aber mitgezählt.</p>
      </div>
    </div>
  );
}
