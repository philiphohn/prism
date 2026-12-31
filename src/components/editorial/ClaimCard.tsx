"use client";

import { AlertTriangle, Bot, Check, ExternalLink, Link2Off, Pencil, Undo2, X } from "lucide-react";
import { useEffect, useState } from "react";
import type { DraftClaim, ReviewStatus } from "@/data/editorial";
import { cn } from "@/lib/format";
import { EVIDENCE, EVIDENCE_ORDER, PROVIDERS } from "@/lib/taxonomy";
import type { EvidenceLevel } from "@/lib/types";

/** Prüfung einer Aussage aus einem KI-Entwurf: Demo (/redaktion) und echte Entwürfe (/redaktion/live). */

export interface ClaimReview { status: ReviewStatus; text: string; evidence: EvidenceLevel }

/** Textstelle mit hervorgehobenem Zitat, wenn das Modell eines angegeben hat und es wörtlich vorkommt. */
function Excerpt({ text, quote }: { text: string; quote?: string }) {
  const at = quote ? text.toLowerCase().indexOf(quote.toLowerCase()) : -1;
  if (!quote || at < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, at)}
      <mark className="rounded bg-amber-soft px-0.5 text-ink">{text.slice(at, at + quote.length)}</mark>
      {text.slice(at + quote.length)}
    </>
  );
}

export const REVIEW_STYLE: Record<ReviewStatus, string> = {
  offen: "bg-line-soft text-muted",
  bestätigt: "bg-ev-good-soft text-ev-good",
  geändert: "bg-sky-soft text-sky-ink",
  abgelehnt: "bg-ev-contested-soft text-ev-contested",
};

export function SupportMeter({ value }: { value: number }) {
  const pct = Math.round(value * 100);
  const color = value >= 0.8 ? "bg-ev-good" : value >= 0.6 ? "bg-ev-limited" : "bg-ev-contested";
  return (
    <div className="flex items-center gap-2" title="Wie gut stützt die gefundene Textstelle die Aussage? (Modellschätzung)">
      <span className="text-[11px] text-muted">Belegstärke</span>
      <span className="h-1.5 w-16 overflow-hidden rounded-full bg-line-soft">
        <span className={cn("block h-full rounded-full", color)} style={{ width: `${pct}%` }} />
      </span>
      <span className="font-mono text-[11px] text-ink-soft">{pct} %</span>
    </div>
  );
}

export function ClaimCard({
  claim, review, onChange, locked,
}: {
  claim: DraftClaim;
  review: ClaimReview;
  onChange: (r: ClaimReview, action: string) => void;
  locked: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(review.text);
  useEffect(() => setDraft(review.text), [review.text]);

  const noSource = !claim.source;
  return (
    <li className={cn("card overflow-hidden", review.status === "abgelehnt" && "opacity-60")}>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line-soft bg-paper/60 px-4 py-2.5">
        <span className="text-xs font-medium text-muted">{claim.section}</span>
        <div className="flex items-center gap-3">
          {!noSource && <SupportMeter value={claim.aiSupport} />}
          <span className={cn("rounded-full px-2 py-px text-[11px] font-medium", REVIEW_STYLE[review.status])}>{review.status}</span>
        </div>
      </div>
      <div className="grid gap-4 p-4 md:grid-cols-2">
        <div>
          <p className="mb-1.5 flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wide text-muted">
            <Bot className="h-3.5 w-3.5" aria-hidden="true" /> Aussage (KI-Entwurf)
          </p>
          {editing ? (
            <div>
              <label htmlFor={`edit-${claim.id}`} className="sr-only">Aussage bearbeiten</label>
              <textarea id={`edit-${claim.id}`} value={draft} onChange={(e) => setDraft(e.target.value)} rows={3}
                className="w-full rounded-lg border border-violet-accent p-2.5 text-[15px] focus:outline-none" />
              <div className="mt-2 flex gap-2">
                <button onClick={() => { onChange({ ...review, text: draft, status: "geändert" }, "Aussage bearbeitet"); setEditing(false); }}
                  className="rounded-full bg-ink px-3 py-1 text-xs font-medium text-white">Speichern</button>
                <button onClick={() => { setDraft(review.text); setEditing(false); }} className="rounded-full border border-line px-3 py-1 text-xs">Abbrechen</button>
              </div>
            </div>
          ) : (
            <p className={cn("text-[15px] leading-relaxed text-ink", review.status === "abgelehnt" && "line-through")}>{review.text}</p>
          )}
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <label htmlFor={`ev-${claim.id}`} className="text-xs text-muted">Evidenzstatus:</label>
            <select
              id={`ev-${claim.id}`}
              value={review.evidence}
              disabled={locked}
              onChange={(e) => onChange({ ...review, evidence: e.target.value as EvidenceLevel, status: review.status === "offen" ? "offen" : "geändert" }, `Evidenzstatus auf „${EVIDENCE[e.target.value as EvidenceLevel].label}“ gesetzt`)}
              className="rounded-lg border border-line bg-surface px-2 py-1 text-xs"
            >
              {EVIDENCE_ORDER.map((l) => <option key={l} value={l}>{EVIDENCE[l].label}</option>)}
            </select>
            {review.evidence !== claim.aiEvidence && <span className="text-[11px] text-muted">(KI-Vorschlag: {EVIDENCE[claim.aiEvidence].label})</span>}
          </div>
        </div>
        <div>
          <p className="mb-1.5 text-[11px] font-medium uppercase tracking-wide text-muted">Gefundene Textstelle</p>
          {claim.source ? (
            <div className="rounded-lg border-l-4 border-mint-accent bg-mint-soft/50 p-3">
              <span className={cn("rounded-full px-2 py-px text-[11px] font-medium", PROVIDERS[claim.source.provider].classes)}>{claim.source.provider}</span>
              {claim.source.passage && <span className="ml-2 font-mono text-[11px] text-muted">{claim.source.passage}</span>}
              <p className="mt-1.5 text-xs font-medium text-ink">{claim.source.title}</p>
              <p className="mt-1.5 font-serif text-[15px] leading-relaxed text-ink-soft"><Excerpt text={claim.source.excerpt} quote={claim.source.quote} /></p>
              {claim.source.url && (
                <a href={claim.source.url} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-1 text-xs text-ink-soft underline-offset-2 hover:text-ink hover:underline">
                  Quelle öffnen <ExternalLink className="h-3 w-3" aria-hidden="true" /><span className="sr-only">(neuer Tab)</span>
                </a>
              )}
            </div>
          ) : (
            <div className="flex items-start gap-2 rounded-lg border border-dashed border-ev-contested/40 bg-ev-contested-soft p-3 text-sm text-ev-contested">
              <Link2Off className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" /> Kein Beleg gefunden
            </div>
          )}
        </div>
      </div>
      {claim.flag && (
        <div className="mx-4 mb-3 flex gap-2 rounded-lg bg-ev-limited-soft px-3 py-2 text-xs text-ev-limited">
          <AlertTriangle className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span><strong>Automatische Prüfung:</strong> {claim.flag}</span>
        </div>
      )}
      {!locked && (
        <div className="flex flex-wrap items-center gap-2 border-t border-line-soft px-4 py-2.5">
          <button
            disabled={noSource}
            title={noSource ? "Aussagen ohne Beleg können nicht bestätigt werden" : undefined}
            onClick={() => onChange({ ...review, status: review.text !== claim.text ? "geändert" : "bestätigt" }, "Aussage bestätigt")}
            className="inline-flex items-center gap-1.5 rounded-full bg-ev-good-soft px-3 py-1 text-xs font-medium text-ev-good hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Check className="h-3.5 w-3.5" aria-hidden="true" /> Beleg passt – bestätigen
          </button>
          <button onClick={() => setEditing(true)} disabled={noSource}
            className="inline-flex items-center gap-1.5 rounded-full border border-line px-3 py-1 text-xs font-medium hover:bg-paper disabled:cursor-not-allowed disabled:opacity-40">
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" /> Bearbeiten
          </button>
          <button onClick={() => onChange({ ...review, status: "abgelehnt" }, "Aussage verworfen")}
            className="inline-flex items-center gap-1.5 rounded-full border border-line px-3 py-1 text-xs font-medium text-ev-contested hover:bg-ev-contested-soft">
            <X className="h-3.5 w-3.5" aria-hidden="true" /> Verwerfen
          </button>
          {review.status !== "offen" && (
            <button onClick={() => onChange({ status: "offen", text: claim.text, evidence: claim.aiEvidence }, "Prüfung zurückgesetzt")}
              className="ml-auto inline-flex items-center gap-1 text-xs text-muted hover:text-ink">
              <Undo2 className="h-3.5 w-3.5" aria-hidden="true" /> Zurücksetzen
            </button>
          )}
        </div>
      )}
    </li>
  );
}
