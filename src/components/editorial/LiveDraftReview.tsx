"use client";

import { AlertTriangle, Bot, CircleCheck, CircleX, ExternalLink, HelpCircle, RotateCcw } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { DraftClaim } from "@/data/editorial";
import type { LiveDraft } from "@/lib/drafts";
import { cn, formatDateTime } from "@/lib/format";
import { PROVIDERS } from "@/lib/taxonomy";
import { ClaimCard, type ClaimReview } from "./ClaimCard";

const SECTIONS: DraftClaim["section"][] = ["Warum ist das relevant?", "Was sagt die Wissenschaft?", "Zahlen und Fakten", "Perspektiven"];

function initial(claims: DraftClaim[]): Record<string, ClaimReview> {
  return Object.fromEntries(claims.map((c) => [c.id, { status: "offen", text: c.text, evidence: c.aiEvidence }]));
}

/** Prüfung im Browser; je Entwurf und Erzeugungszeit ein eigener Speicherplatz. */
function useReviews(draft: LiveDraft) {
  const key = `prism-live-entwurf-v1:${draft.topicId}:${draft.generatedAt}`;
  const [reviews, setReviews] = useState(() => initial(draft.claims));
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    try {
      const raw = localStorage.getItem(key);
      if (raw) setReviews({ ...initial(draft.claims), ...JSON.parse(raw) });
    } catch { /* ungültigen Speicher ignorieren */ }
    setLoaded(true);
  }, [key, draft.claims]);
  useEffect(() => {
    if (loaded) try { localStorage.setItem(key, JSON.stringify(reviews)); } catch { /* ignore */ }
  }, [key, reviews, loaded]);
  return [reviews, setReviews] as const;
}

export function LiveDraftReview({ draft }: { draft: LiveDraft }) {
  const [reviews, setReviews] = useReviews(draft);
  const counts = useMemo(() => {
    const all = Object.values(reviews);
    return {
      done: all.filter((r) => r.status !== "offen").length,
      rejected: all.filter((r) => r.status === "abgelehnt").length,
      flagged: draft.claims.filter((c) => c.flag).length,
    };
  }, [reviews, draft.claims]);
  const used = draft.sources.filter((s) => s.fits);
  const hasDip = draft.sources.some((s) => s.provider === "Bundestag-DIP");

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <Link href="/redaktion/live" className="text-sm text-ink-soft hover:text-ink">← Zum Live-Themenradar</Link>
      <p className="eyebrow mt-4 flex items-center gap-2"><Bot className="h-3.5 w-3.5" aria-hidden="true" /> Interner Bereich · KI-Entwurf</p>
      <h1 className="mt-2 font-serif text-3xl font-semibold sm:text-4xl">{draft.title}</h1>
      <p className="mt-1 text-sm text-muted">
        Thema im Radar: {draft.label} · Entwurf von {draft.model}, {formatDateTime(draft.generatedAt)} ·{" "}
        {draft.passages} Textstellen aus {draft.sources.length} {draft.sources.length === 1 ? "Quelle" : "Quellen"}
      </p>

      <div className="mt-5 flex gap-3 rounded-xl border border-ev-limited/20 bg-ev-limited-soft p-4 text-sm text-ink-soft">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-ev-limited" aria-hidden="true" />
        <p>
          <strong className="text-ink">Ungeprüfter Entwurf eines Sprachmodells.</strong> Grundlage sind nur die Fachquellen rechts, keine
          Medientexte. Das Modell kennt das aktuelle Ereignis deshalb nicht. Jede Aussage nennt eine Textstelle mit Zitat. PRISM hat geprüft, ob
          das Zitat dort wörtlich steht, aber nicht, ob es die Aussage trägt. Das prüft die Redaktion.
        </p>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_340px]">
        <div className="min-w-0 space-y-8">
          <section className="card p-5">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-semibold">Teaser und Relevanz</h2>
              <span className="rounded-full bg-ev-contested-soft px-2 py-px text-[11px] font-medium text-ev-contested">ohne eigenen Beleg</span>
            </div>
            <p className="mt-2 text-[15px] text-ink">{draft.teaser || "–"}</p>
            <p className="mt-2 text-sm text-ink-soft">{draft.relevance || "–"}</p>
          </section>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted" role="status">
              {counts.done} von {draft.claims.length} Aussagen geprüft · {counts.rejected} verworfen · {counts.flagged} mit Hinweis der automatischen Prüfung
            </p>
            <button
              type="button"
              onClick={() => setReviews(initial(draft.claims))}
              className="inline-flex items-center gap-1 text-xs text-muted hover:text-ink"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" /> Prüfung zurücksetzen
            </button>
          </div>

          {draft.claims.length === 0 && (
            <p className="card p-5 text-sm text-ink-soft">Das Modell hat keine Aussage gemacht, weil keine Quelle zum Thema passte.</p>
          )}
          {SECTIONS.map((section) => {
            const claims = draft.claims.filter((c) => c.section === section);
            if (!claims.length) return null;
            return (
              <section key={section}>
                <h2 className="mb-3 font-serif text-xl font-semibold">{section}</h2>
                <ul className="space-y-4">
                  {claims.map((c) => (
                    <ClaimCard
                      key={c.id}
                      claim={c}
                      review={reviews[c.id]}
                      locked={false}
                      onChange={(r) => setReviews((prev) => ({ ...prev, [c.id]: r }))}
                    />
                  ))}
                </ul>
              </section>
            );
          })}
        </div>

        <aside className="space-y-6">
          <section className="card p-5">
            <h2 className="font-semibold">Fachquellen</h2>
            <p className="mt-1 text-xs text-muted">{used.length} von {draft.sources.length} hält das Modell für passend.</p>
            <ul className="mt-3 space-y-3">
              {draft.sources.map((s) => (
                <li key={s.id} className={cn("text-sm", !s.fits && "opacity-60")}>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[11px] text-muted">{s.id}</span>
                    <span className={cn("rounded-full px-2 py-px text-[11px] font-medium", PROVIDERS[s.provider].classes)}>{s.provider}</span>
                    {s.fits
                      ? <CircleCheck className="h-3.5 w-3.5 text-ev-good" aria-label="passend" />
                      : <CircleX className="h-3.5 w-3.5 text-ev-contested" aria-label="nicht passend" />}
                  </div>
                  <a href={s.url} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex items-start gap-1 text-ink underline-offset-2 hover:underline">
                    <span>{s.title}</span>
                    <ExternalLink className="mt-1 h-3 w-3 shrink-0" aria-hidden="true" /><span className="sr-only">(neuer Tab)</span>
                  </a>
                  <p className="text-xs text-muted">{[s.detail, s.date].filter(Boolean).join(" · ")}</p>
                  {s.reason && <p className="mt-0.5 text-xs text-ink-soft">Modell: {s.reason}</p>}
                </li>
              ))}
            </ul>
            {hasDip && <p className="mt-4 text-[11px] text-muted">Quelle der Drucksachen: Deutscher Bundestag/Bundesrat – DIP</p>}
          </section>

          {draft.openQuestions.length > 0 && (
            <section className="card p-5">
              <h2 className="flex items-center gap-2 font-semibold"><HelpCircle className="h-4 w-4" aria-hidden="true" /> Offene Fragen</h2>
              <ul className="mt-3 space-y-2 text-sm text-ink-soft">
                {draft.openQuestions.map((q) => <li key={q}>• {q}</li>)}
              </ul>
            </section>
          )}

          <section className="card p-5 text-sm text-ink-soft">
            <h2 className="font-semibold text-ink">Wie es weitergeht</h2>
            <p className="mt-2">
              Die Prüfung wird nur in diesem Browser gespeichert. Veröffentlichen geht hier noch nicht: Dafür fehlen Konten für die Redaktion und
              eine Vier-Augen-Freigabe mit echten Personen. Wie das aussehen soll, zeigt die <Link href="/redaktion" className="underline">Demo</Link>.
            </p>
          </section>
        </aside>
      </div>
    </div>
  );
}
