"use client";

import { Info, Link2, Newspaper } from "lucide-react";
import { useState } from "react";
import { NEWS_OUTLETS, TOTAL_WEIGHT } from "@/config/news-sources";
import { categoryById } from "@/lib/taxonomy";
import type { CategoryId, Coverage } from "@/lib/types";
import { cn, formatDateTime } from "@/lib/format";
import { Overlay } from "./Overlay";

const HATCH = {
  backgroundImage:
    "repeating-linear-gradient(135deg, rgba(255,255,255,0.75) 0 2px, transparent 2px 5px)",
};

export function coverageStats(coverage: Coverage) {
  const reported = NEWS_OUTLETS.filter((o) => coverage.outletIds.includes(o.id));
  const weight = reported.reduce((s, o) => s + o.weight, 0);
  const percent = Math.round((weight / TOTAL_WEIGHT) * 100);
  const agencyIds = new Set(coverage.agencyClusters.flatMap((c) => c.outletIds));
  const independent = reported.filter((o) => !agencyIds.has(o.id)).length;
  return { reported, percent, agencyIds, independent, count: reported.length };
}

export function CoverageSegments({
  coverage,
  category,
  size = "md",
  outlets = NEWS_OUTLETS,
}: {
  coverage: Coverage;
  /** null = ohne Kategorie (neutrale Farbe) */
  category: CategoryId | null;
  size?: "sm" | "md" | "lg";
  /** Segmente in dieser Reihenfolge, z. B. die realen Quellen im Live-Radar */
  outlets?: { id: string; name: string }[];
}) {
  const dot = category ? categoryById(category).tone.dot : "bg-muted/60";
  const agencyIds = new Set(coverage.agencyClusters.flatMap((c) => c.outletIds));
  return (
    <div className={cn("flex", size === "lg" ? "gap-1.5" : "gap-1")} aria-hidden="true">
      {outlets.map((o) => {
        const on = coverage.outletIds.includes(o.id);
        return (
          <span
            key={o.id}
            title={o.name}
            className={cn(
              "flex-1 rounded-full",
              size === "sm" ? "h-1.5" : size === "md" ? "h-2" : "h-3",
              on ? dot : "bg-line",
            )}
            style={on && agencyIds.has(o.id) ? HATCH : undefined}
          />
        );
      })}
    </div>
  );
}

export function CoverageMeter({
  coverage,
  category,
  topicTitle,
  variant = "card",
}: {
  coverage: Coverage;
  category: CategoryId;
  topicTitle: string;
  variant?: "card" | "full";
}) {
  const [open, setOpen] = useState(false);
  const s = coverageStats(coverage);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn(
          "group relative z-10 block w-full rounded-xl text-left transition-colors",
          variant === "card" ? "-mx-2 px-2 py-1.5 hover:bg-line-soft" : "card p-5 hover:border-violet-line",
        )}
        aria-haspopup="dialog"
        aria-label={`Medienabdeckung: ${s.count} von ${NEWS_OUTLETS.length} Quellen berichten. Details anzeigen`}
      >
        <div className="mb-2 flex items-baseline justify-between gap-2 text-xs">
          <span className="font-medium text-ink">
            {s.count} von {NEWS_OUTLETS.length} Quellen berichten
          </span>
          <span className="text-muted group-hover:text-ink">
            {variant === "card" ? "Wer?" : "Alle Medien anzeigen →"}
          </span>
        </div>
        <CoverageSegments coverage={coverage} category={category} size={variant === "card" ? "sm" : "lg"} />
        {variant === "full" && (
          <p className="mt-3 text-xs leading-relaxed text-muted">
            Medienabdeckung {s.percent} % · {s.independent} mit eigenständiger Berichterstattung
            {coverage.agencyClusters.length > 0 && " · schraffiert = beruht auf Agenturmeldung"}
          </p>
        )}
      </button>

      <Overlay
        open={open}
        onClose={() => setOpen(false)}
        eyebrow={<span className="eyebrow">Medienabdeckung · Ebene 1</span>}
        title={topicTitle}
      >
        <div className="mb-5 grid grid-cols-3 gap-3 text-center">
          <div className="rounded-xl bg-paper p-3">
            <div className="font-serif text-2xl font-semibold">{s.count}/{NEWS_OUTLETS.length}</div>
            <div className="text-xs text-muted">Medien berichten</div>
          </div>
          <div className="rounded-xl bg-paper p-3">
            <div className="font-serif text-2xl font-semibold">{s.percent} %</div>
            <div className="text-xs text-muted">Medienabdeckung</div>
          </div>
          <div className="rounded-xl bg-paper p-3">
            <div className="font-serif text-2xl font-semibold">{s.independent}</div>
            <div className="text-xs text-muted">eigenständig</div>
          </div>
        </div>

        <CoverageSegments coverage={coverage} category={category} size="lg" />

        <ul className="mt-5 divide-y divide-line-soft">
          {NEWS_OUTLETS.map((o) => {
            const on = coverage.outletIds.includes(o.id);
            const cluster = coverage.agencyClusters.find((c) => c.outletIds.includes(o.id));
            return (
              <li key={o.id} className="flex items-center gap-3 py-2.5">
                <span
                  className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-lg", on ? categoryById(category).tone.soft : "bg-line-soft")}
                >
                  <Newspaper className={cn("h-4 w-4", on ? categoryById(category).tone.ink : "text-muted/60")} aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className={cn("text-sm font-medium", on ? "text-ink" : "text-muted")}>{o.name}</div>
                  <div className="truncate text-xs text-muted">{o.type}</div>
                </div>
                <div className="text-right text-xs">
                  {on ? (
                    <>
                      <span className="font-medium text-ink">berichtet</span>
                      <span className="block text-muted">
                        {coverage.articles[o.id] ?? 1} Artikel
                      </span>
                      {cluster && (
                        <span className="mt-0.5 inline-flex items-center gap-1 rounded-full bg-ev-limited-soft px-1.5 py-px text-[11px] text-ev-limited">
                          <Link2 className="h-3 w-3" aria-hidden="true" /> {cluster.agency}
                        </span>
                      )}
                    </>
                  ) : (
                    <span className="text-muted">nicht berichtet</span>
                  )}
                </div>
              </li>
            );
          })}
        </ul>

        {coverage.agencyClusters.map((c) => (
          <div key={c.agency} className="mt-4 flex gap-3 rounded-xl border border-ev-limited/20 bg-ev-limited-soft p-4 text-sm text-ink-soft">
            <Link2 className="mt-0.5 h-4 w-4 shrink-0 text-ev-limited" aria-hidden="true" />
            <p><strong className="font-semibold text-ink">Abhängigkeit erkannt:</strong> {c.note}</p>
          </div>
        ))}

        <div className="mt-4 flex gap-3 rounded-xl bg-paper p-4 text-sm text-ink-soft">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
          <div className="space-y-1.5">
            <p>
              <strong className="font-semibold text-ink">Wichtig:</strong> Die Medienabdeckung zeigt nur, <em>worüber</em> gesprochen wird.
              Sie ist ausdrücklich <strong className="font-semibold text-ink">kein Indikator für Wahrheit oder wissenschaftliche Evidenz</strong>.
            </p>
            <p className="text-xs text-muted">
              Jede Quelle zählt gleich und pro Thema höchstens einmal – unabhängig von der Zahl ihrer Artikel. Erstmals erkannt: {formatDateTime(coverage.firstSeen)}.
            </p>
          </div>
        </div>
      </Overlay>
    </>
  );
}
