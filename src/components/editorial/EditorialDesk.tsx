"use client";

import {
  AlertTriangle, Bot, Check, CheckCircle2, ChevronRight, CircleDot, ClipboardCheck, FileSearch, History,
  Inbox, Link2Off, Lock, Pencil, Radio, RotateCcw, Send, ShieldCheck, Sparkles, Trash2, Undo2, UserCheck, X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { NEWS_OUTLETS } from "@/config/news-sources";
import { CANDIDATES, THRESHOLD, type Candidate, type DraftClaim, type ReviewStatus } from "@/data/editorial";
import { categoryById, EVIDENCE, EVIDENCE_ORDER, PROVIDERS } from "@/lib/taxonomy";
import type { EvidenceLevel } from "@/lib/types";
import { cn, formatDateTime } from "@/lib/format";
import { CategoryBadge } from "../CategoryBadge";
import { CoverageSegments } from "../CoverageMeter";
import { EvidenceBadge } from "../EvidenceBadge";

/* ---------- Zustand ---------- */

type CandidateStatus = "neu" | "in Bearbeitung" | "verworfen" | "veröffentlicht";

interface ClaimReview { status: ReviewStatus; text: string; evidence: EvidenceLevel }
interface LogEntry { at: string; actor: string; action: string; target: string }

interface DeskState {
  status: Record<string, CandidateStatus>;
  meta: Record<string, { title: string; teaser: string; relevance: string }>;
  reviews: Record<string, Record<string, ClaimReview>>;
  sources: Record<string, string[]>;
  checks: Record<string, { balance: boolean; coverage: boolean }>;
  approvals: Record<string, { first: boolean; second: boolean }>;
  log: LogEntry[];
}

const ME = "Demo-Redakteur:in";
const SECOND = "Zweitprüfung (simuliert)";
const STORAGE_KEY = "prism-redaktion-demo-v1";

function initialState(): DeskState {
  const s: DeskState = { status: {}, meta: {}, reviews: {}, sources: {}, checks: {}, approvals: {}, log: [] };
  for (const c of CANDIDATES) {
    s.status[c.id] = "neu";
    s.sources[c.id] = c.suggestedSources.filter((x) => x.relevance >= 0.8).map((x) => x.id);
    s.checks[c.id] = { balance: false, coverage: false };
    s.approvals[c.id] = { first: false, second: false };
    if (c.draft) {
      s.meta[c.id] = { title: c.draft.title, teaser: c.draft.teaser, relevance: c.draft.relevance };
      s.reviews[c.id] = Object.fromEntries(c.draft.claims.map((cl) => [cl.id, { status: "offen", text: cl.text, evidence: cl.aiEvidence }]));
    }
  }
  s.log.push({ at: "2026-11-29T07:12:00+01:00", actor: "Pipeline", action: "KI-Entwurf erstellt", target: "Krankenhausreform" });
  s.log.push({ at: "2026-11-29T06:40:00+01:00", actor: "Pipeline", action: "KI-Entwurf erstellt", target: "Sanierung des Schienennetzes" });
  s.log.push({ at: "2026-11-29T06:00:00+01:00", actor: "Pipeline", action: "4 Themen erkannt (Abruf von 10 Quellen)", target: "Themenradar" });
  return s;
}

function useDeskState() {
  const [state, setState] = useState<DeskState>(initialState);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setState(JSON.parse(raw));
    } catch { /* Demo: ungültigen Speicher ignorieren */ }
    setLoaded(true);
  }, []);
  useEffect(() => {
    if (loaded) try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch { /* ignore */ }
  }, [state, loaded]);
  return [state, setState] as const;
}

/* ---------- Hilfskomponenten ---------- */

const STATUS_STYLE: Record<CandidateStatus, string> = {
  neu: "bg-sky-soft text-sky-ink",
  "in Bearbeitung": "bg-amber-soft text-amber-ink",
  verworfen: "bg-line-soft text-muted",
  veröffentlicht: "bg-ev-good-soft text-ev-good",
};

const REVIEW_STYLE: Record<ReviewStatus, string> = {
  offen: "bg-line-soft text-muted",
  bestätigt: "bg-ev-good-soft text-ev-good",
  geändert: "bg-sky-soft text-sky-ink",
  abgelehnt: "bg-ev-contested-soft text-ev-contested",
};

function SupportMeter({ value }: { value: number }) {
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

function ClaimCard({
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
              <p className="mt-1.5 text-xs font-medium text-ink">{claim.source.title}</p>
              <p className="mt-1.5 font-serif text-[15px] leading-relaxed text-ink-soft">{claim.source.excerpt}</p>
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

/* ---------- Hauptkomponente ---------- */

type View = "radar" | "pruefung" | "historie";

export function EditorialDesk() {
  const [state, setState] = useDeskState();
  const [view, setView] = useState<View>("radar");
  const [selected, setSelected] = useState<string>("krankenhausreform");
  const [flash, setFlash] = useState<string | null>(null);

  const log = useCallback((action: string, target: string, actor = ME) => {
    setState((s) => ({ ...s, log: [{ at: new Date().toISOString(), actor, action, target }, ...s.log] }));
  }, [setState]);

  const candidate = CANDIDATES.find((c) => c.id === selected)!;
  const sorted = useMemo(() => [...CANDIDATES].sort((a, b) => b.coverage.outletIds.length - a.coverage.outletIds.length), []);

  const openReview = (c: Candidate) => {
    setSelected(c.id);
    setView("pruefung");
    if (state.status[c.id] === "neu" && c.draft) {
      setState((s) => ({ ...s, status: { ...s.status, [c.id]: "in Bearbeitung" } }));
      log("Prüfung begonnen", c.title);
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const reset = () => {
    try { localStorage.removeItem(STORAGE_KEY); } catch { /* ignore */ }
    setState(initialState());
    setView("radar");
    setFlash("Demo wurde zurückgesetzt.");
  };

  useEffect(() => { if (flash) { const t = setTimeout(() => setFlash(null), 3500); return () => clearTimeout(t); } }, [flash]);

  const tabs: { id: View; label: string; icon: typeof Inbox; count?: number }[] = [
    { id: "radar", label: "Themenradar", icon: Inbox, count: CANDIDATES.filter((c) => state.status[c.id] === "neu").length },
    { id: "pruefung", label: "Entwurf prüfen", icon: FileSearch },
    { id: "historie", label: "Änderungshistorie", icon: History, count: state.log.length },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      {/* Kopf */}
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="eyebrow flex items-center gap-2"><Lock className="h-3.5 w-3.5" aria-hidden="true" /> Interner Bereich · Demo</p>
          <h1 className="mt-2 font-serif text-4xl font-semibold">Redaktion</h1>
          <p className="mt-1 max-w-2xl text-ink-soft">
            Hier prüft die Redaktion, was die Pipeline vorschlägt. <strong className="text-ink">Nichts wird ohne menschliche Freigabe veröffentlicht.</strong>
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1.5 text-sm">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-violet-soft text-xs font-semibold text-violet-ink">DR</span> {ME}
          </span>
          {/* normaler Link statt next/link: die Seite ist passwortgeschützt (Basic Auth) */}
          <a href="/redaktion/live" className="inline-flex items-center gap-1.5 rounded-full border border-line px-3 py-1.5 text-sm text-ink-soft hover:bg-surface">
            <Radio className="h-4 w-4" aria-hidden="true" /> Live-Radar
          </a>
          <button onClick={reset} className="inline-flex items-center gap-1.5 rounded-full border border-line px-3 py-1.5 text-sm text-ink-soft hover:bg-surface">
            <RotateCcw className="h-4 w-4" aria-hidden="true" /> Demo zurücksetzen
          </button>
        </div>
      </div>

      {flash && <div role="status" className="mt-4 rounded-xl bg-ev-good-soft px-4 py-2.5 text-sm text-ev-good">{flash}</div>}

      <div className="mt-6 flex gap-1 overflow-x-auto border-b border-line" role="tablist" aria-label="Redaktionsbereiche">
        {tabs.map((t) => (
          <button key={t.id} role="tab" aria-selected={view === t.id} onClick={() => setView(t.id)}
            className={cn("-mb-px inline-flex items-center gap-2 whitespace-nowrap border-b-2 px-4 py-2.5 text-sm", view === t.id ? "border-ink font-medium text-ink" : "border-transparent text-muted hover:text-ink")}>
            <t.icon className="h-4 w-4" aria-hidden="true" /> {t.label}
            {!!t.count && <span className="rounded-full bg-line-soft px-1.5 text-xs">{t.count}</span>}
          </button>
        ))}
      </div>

      <div className="pt-8" role="tabpanel">
        {view === "radar" && (
          <Radar
            candidates={sorted}
            state={state}
            onOpen={openReview}
            onDiscard={(c) => { setState((s) => ({ ...s, status: { ...s.status, [c.id]: "verworfen" } })); log("Thema verworfen (nicht relevant genug)", c.title); }}
            onRestore={(c) => { setState((s) => ({ ...s, status: { ...s.status, [c.id]: "neu" } })); log("Thema wiederhergestellt", c.title); }}
            onRequest={(c) => { log("KI-Entwurf angefordert (Demo: in Warteschlange)", c.title); setFlash(`Entwurf für „${c.title}“ angefordert. In dieser Demo liegen Entwürfe für zwei Themen bereits vor.`); }}
          />
        )}
        {view === "pruefung" && (candidate.draft ? (
          <Review key={candidate.id} candidate={candidate} state={state} setState={setState} log={log} onBack={() => setView("radar")} />
        ) : (
          <div className="rounded-2xl border border-dashed border-line p-10 text-center text-ink-soft">
            Für dieses Thema liegt noch kein Entwurf vor. <button className="underline" onClick={() => setView("radar")}>Zum Themenradar</button>
          </div>
        ))}
        {view === "historie" && <Log entries={state.log} />}
      </div>
    </div>
  );
}

/* ---------- Themenradar ---------- */

function Radar({ candidates, state, onOpen, onDiscard, onRestore, onRequest }: {
  candidates: Candidate[]; state: DeskState;
  onOpen: (c: Candidate) => void; onDiscard: (c: Candidate) => void; onRestore: (c: Candidate) => void; onRequest: (c: Candidate) => void;
}) {
  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_300px]">
      <div>
        <div className="mb-4 flex items-baseline justify-between">
          <h2 className="font-serif text-2xl font-semibold">Automatisch erkannte Themen</h2>
          <span className="text-sm text-muted">Letzter Abruf: heute, 06:00 Uhr</span>
        </div>
        <ul className="space-y-3">
          {candidates.map((c) => {
            const n = c.coverage.outletIds.length;
            const below = n < THRESHOLD;
            const st = state.status[c.id];
            return (
              <li key={c.id} className={cn("card p-5", st === "verworfen" && "opacity-60")}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <CategoryBadge id={c.category} />
                      <span className={cn("rounded-full px-2 py-0.5 text-xs font-medium", STATUS_STYLE[st])}>{st}</span>
                      {below && <span className="rounded-full bg-line-soft px-2 py-0.5 text-xs text-muted">unter Schwelle ({THRESHOLD}/10)</span>}
                    </div>
                    <h3 className="mt-2 font-serif text-xl font-semibold">{c.title}</h3>
                    <p className="mt-1 text-sm text-muted">{c.articleCount} Artikel · Schlagworte: {c.keywords.join(", ")}</p>
                  </div>
                  <div className="text-right">
                    <div className="font-serif text-2xl font-semibold">{n}/10</div>
                    <div className="text-xs text-muted">{n * 10} % Abdeckung</div>
                  </div>
                </div>
                <div className="mt-4"><CoverageSegments coverage={c.coverage} category={c.category} /></div>
                {c.coverage.agencyClusters.length > 0 && (
                  <p className="mt-2 text-xs text-ev-limited">
                    Agenturabhängigkeit: {c.coverage.agencyClusters.map((a) => `${a.outletIds.length} Medien über ${a.agency}`).join(", ")}
                  </p>
                )}
                <div className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
                  <div>
                    <p className="mb-1 text-xs font-medium text-muted">Vorgeschlagene Fachquellen</p>
                    <ul className="space-y-1">
                      {c.suggestedSources.slice(0, 3).map((s) => (
                        <li key={s.id} className="flex items-center gap-2 text-xs">
                          <span className={cn("shrink-0 whitespace-nowrap rounded px-1.5 py-px font-medium", PROVIDERS[s.provider].classes)}>{s.provider}</span>
                          <span className="truncate text-ink-soft">{s.title}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="flex flex-wrap items-end justify-end gap-2">
                    {st === "verworfen" ? (
                      <button onClick={() => onRestore(c)} className="rounded-full border border-line px-3 py-1.5 text-xs">Wiederherstellen</button>
                    ) : (
                      <>
                        {st !== "veröffentlicht" && (
                          <button onClick={() => onDiscard(c)} className="inline-flex items-center gap-1 rounded-full border border-line px-3 py-1.5 text-xs text-ink-soft hover:bg-paper">
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" /> Verwerfen
                          </button>
                        )}
                        {c.draft ? (
                          <button onClick={() => onOpen(c)} className="inline-flex items-center gap-1 rounded-full bg-ink px-3.5 py-1.5 text-xs font-medium text-white hover:bg-ink/90">
                            {st === "veröffentlicht" ? "Ansehen" : "KI-Entwurf prüfen"} <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        ) : (
                          <button onClick={() => onRequest(c)} disabled={below}
                            className="inline-flex items-center gap-1 rounded-full border border-ink/20 px-3.5 py-1.5 text-xs font-medium disabled:cursor-not-allowed disabled:opacity-40">
                            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" /> Entwurf anfordern
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
      <aside className="space-y-4">
        <div className="card p-5">
          <h3 className="font-semibold">So funktioniert das Radar</h3>
          <ol className="mt-3 space-y-2 text-sm text-ink-soft">
            <li>1. {NEWS_OUTLETS.length} Quellen werden regelmäßig abgerufen.</li>
            <li>2. Ähnliche Artikel werden zu Themen gebündelt.</li>
            <li>3. Pro Thema zählt jede Quelle einmal.</li>
            <li>4. Ab {THRESHOLD}/10 wird ein KI-Entwurf erstellt.</li>
          </ol>
          <a href="/redaktion/live" className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-violet-ink hover:underline">
            <Radio className="h-4 w-4" aria-hidden="true" /> Live-Radar mit echten Feeds
          </a>
        </div>
        <div className="card p-5">
          <h3 className="flex items-center gap-2 font-semibold"><ShieldCheck className="h-4 w-4 text-ev-good" aria-hidden="true" /> Redaktionsregeln</h3>
          <ul className="mt-3 space-y-2 text-sm text-ink-soft">
            <li>• Keine Aussage ohne Beleg.</li>
            <li>• Jede Aussage einzeln prüfen.</li>
            <li>• Keine künstliche Ausgewogenheit.</li>
            <li>• Vier-Augen-Prinzip vor Veröffentlichung.</li>
          </ul>
        </div>
      </aside>
    </div>
  );
}

/* ---------- Prüfung & Freigabe ---------- */

function Review({ candidate, state, setState, log, onBack }: {
  candidate: Candidate; state: DeskState;
  setState: React.Dispatch<React.SetStateAction<DeskState>>;
  log: (action: string, target: string, actor?: string) => void;
  onBack: () => void;
}) {
  const draft = candidate.draft!;
  const id = candidate.id;
  const reviews = state.reviews[id];
  const meta = state.meta[id];
  const checks = state.checks[id];
  const approvals = state.approvals[id];
  const published = state.status[id] === "veröffentlicht";
  const [editMeta, setEditMeta] = useState(false);
  const [metaDraft, setMetaDraft] = useState(meta);

  const claims = draft.claims;
  const done = claims.filter((c) => reviews[c.id].status !== "offen").length;
  const allReviewed = done === claims.length;
  const unsupported = claims.some((c) => !c.source && reviews[c.id].status !== "abgelehnt");
  const kept = claims.filter((c) => ["bestätigt", "geändert"].includes(reviews[c.id].status));
  const ready = allReviewed && !unsupported && checks.balance && checks.coverage && approvals.first && approvals.second && kept.length > 0;

  const updateClaim = (claim: DraftClaim, r: ClaimReview, action: string) => {
    setState((s) => ({ ...s, reviews: { ...s.reviews, [id]: { ...s.reviews[id], [claim.id]: r } } }));
    log(`${action}: „${r.text.slice(0, 60)}${r.text.length > 60 ? "…" : ""}“`, candidate.title);
  };

  const setCheck = (k: "balance" | "coverage", v: boolean) => {
    setState((s) => ({ ...s, checks: { ...s.checks, [id]: { ...s.checks[id], [k]: v } } }));
    log(v ? (k === "balance" ? "Perspektiven-Gewichtung geprüft" : "Medienabdeckung & Agenturabhängigkeit geprüft") : "Prüfpunkt zurückgenommen", candidate.title);
  };

  const approve = (which: "first" | "second") => {
    setState((s) => ({ ...s, approvals: { ...s.approvals, [id]: { ...s.approvals[id], [which]: true } } }));
    log(which === "first" ? "Erste Freigabe erteilt" : "Zweite Freigabe erteilt (Vier-Augen-Prinzip)", candidate.title, which === "first" ? ME : SECOND);
  };

  const publish = () => {
    setState((s) => ({ ...s, status: { ...s.status, [id]: "veröffentlicht" } }));
    log(`Wissenskarte veröffentlicht (v1.0, ${kept.length} Aussagen)`, candidate.title);
  };

  const saveMeta = () => {
    setState((s) => ({ ...s, meta: { ...s.meta, [id]: metaDraft } }));
    setEditMeta(false);
    log("Titel/Zusammenfassung bearbeitet", candidate.title);
  };

  const toggleSource = (sid: string) => {
    const on = state.sources[id].includes(sid);
    setState((s) => ({ ...s, sources: { ...s.sources, [id]: on ? s.sources[id].filter((x) => x !== sid) : [...s.sources[id], sid] } }));
    log(on ? "Fachquelle entfernt" : "Fachquelle übernommen", candidate.title);
  };

  const sections = Array.from(new Set(claims.map((c) => c.section)));
  const evCounts = EVIDENCE_ORDER.map((l) => ({ l, n: kept.filter((c) => reviews[c.id].evidence === l).length })).filter((x) => x.n);

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div className="min-w-0 space-y-6">
        <button onClick={onBack} className="text-sm text-ink-soft hover:text-ink">← Zurück zum Themenradar</button>

        {/* Karteninhalt */}
        <div className="card p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <CategoryBadge id={candidate.category} />
              <span className="inline-flex items-center gap-1 rounded-full bg-violet-soft px-2 py-0.5 text-xs text-violet-ink"><Bot className="h-3 w-3" aria-hidden="true" /> KI-Entwurf</span>
            </div>
            <span className="text-xs text-muted">{draft.model} · {formatDateTime(draft.generatedAt)}</span>
          </div>
          {editMeta ? (
            <div className="mt-4 space-y-3">
              {(["title", "teaser", "relevance"] as const).map((k) => (
                <div key={k}>
                  <label htmlFor={`meta-${k}`} className="mb-1 block text-xs font-medium text-muted">{{ title: "Titel", teaser: "Zusammenfassung", relevance: "Warum relevant?" }[k]}</label>
                  {k === "title" ? (
                    <input id={`meta-${k}`} value={metaDraft[k]} onChange={(e) => setMetaDraft({ ...metaDraft, [k]: e.target.value })} className="w-full rounded-lg border border-line p-2.5 font-serif text-lg focus:border-violet-accent focus:outline-none" />
                  ) : (
                    <textarea id={`meta-${k}`} rows={2} value={metaDraft[k]} onChange={(e) => setMetaDraft({ ...metaDraft, [k]: e.target.value })} className="w-full rounded-lg border border-line p-2.5 text-sm focus:border-violet-accent focus:outline-none" />
                  )}
                </div>
              ))}
              <div className="flex gap-2">
                <button onClick={saveMeta} className="rounded-full bg-ink px-4 py-1.5 text-sm font-medium text-white">Speichern</button>
                <button onClick={() => { setMetaDraft(meta); setEditMeta(false); }} className="rounded-full border border-line px-4 py-1.5 text-sm">Abbrechen</button>
              </div>
            </div>
          ) : (
            <>
              <h2 className="mt-4 font-serif text-2xl font-semibold">{meta.title}</h2>
              <p className="mt-2 text-ink-soft">{meta.teaser}</p>
              <p className="mt-2 text-sm text-ink-soft"><span className="font-medium text-ink">Warum relevant? </span>{meta.relevance}</p>
              {!published && (
                <button onClick={() => { setMetaDraft(meta); setEditMeta(true); }} className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-line px-3 py-1 text-xs font-medium hover:bg-paper">
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" /> Titel & Zusammenfassung bearbeiten
                </button>
              )}
            </>
          )}
        </div>

        {/* Fachquellen */}
        <div className="card p-5">
          <h3 className="font-semibold">Vorgeschlagene wissenschaftliche & institutionelle Quellen</h3>
          <ul className="mt-3 divide-y divide-line-soft">
            {candidate.suggestedSources.map((s) => (
              <li key={s.id} className="flex items-center gap-3 py-2.5">
                <input type="checkbox" id={`src-${s.id}`} checked={state.sources[id].includes(s.id)} disabled={published} onChange={() => toggleSource(s.id)} className="accent-violet-ink" />
                <label htmlFor={`src-${s.id}`} className="min-w-0 flex-1 cursor-pointer">
                  <span className="flex flex-wrap items-center gap-2 text-sm">
                    <span className={cn("rounded px-1.5 py-px text-xs font-medium", PROVIDERS[s.provider].classes)}>{s.provider}</span>
                    <span className="text-ink">{s.title}</span>
                  </span>
                  <span className="text-xs text-muted">{s.reason}</span>
                </label>
                <span className="font-mono text-xs text-muted" title="Relevanz laut semantischer Suche">{Math.round(s.relevance * 100)} %</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Aussagen */}
        <div>
          <div className="mb-3 flex items-baseline justify-between">
            <h3 className="font-serif text-xl font-semibold">Aussagen und Belege prüfen</h3>
            <span className="text-sm text-muted">{done} von {claims.length} geprüft</span>
          </div>
          <div className="mb-5 h-2 overflow-hidden rounded-full bg-line-soft">
            <div className="prism-gradient h-full rounded-full transition-all duration-500" style={{ width: `${(done / claims.length) * 100}%` }} />
          </div>
          {sections.map((sec) => (
            <div key={sec} className="mb-6">
              <h4 className="eyebrow mb-2">{sec}</h4>
              <ul className="space-y-3">
                {claims.filter((c) => c.section === sec).map((c) => (
                  <ClaimCard key={c.id} claim={c} review={reviews[c.id]} locked={published} onChange={(r, a) => updateClaim(c, r, a)} />
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      {/* Freigabe */}
      <aside>
        <div className="sticky top-28 space-y-4">
          <div className="card p-5">
            <h3 className="flex items-center gap-2 font-semibold"><ClipboardCheck className="h-4 w-4" aria-hidden="true" /> Freigabe & Veröffentlichung</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <Req ok={allReviewed} label={`Alle Aussagen geprüft (${done}/${claims.length})`} />
              <Req ok={!unsupported} label="Keine Aussage ohne Beleg" />
              <li>
                <label className="flex cursor-pointer items-start gap-2.5">
                  <input type="checkbox" checked={checks.coverage} disabled={published} onChange={(e) => setCheck("coverage", e.target.checked)} className="mt-0.5 accent-violet-ink" />
                  <span className={checks.coverage ? "text-ink" : "text-ink-soft"}>Medienabdeckung & Agenturabhängigkeit geprüft</span>
                </label>
              </li>
              <li>
                <label className="flex cursor-pointer items-start gap-2.5">
                  <input type="checkbox" checked={checks.balance} disabled={published} onChange={(e) => setCheck("balance", e.target.checked)} className="mt-0.5 accent-violet-ink" />
                  <span className={checks.balance ? "text-ink" : "text-ink-soft"}>Perspektiven geprüft – keine falsche Ausgewogenheit</span>
                </label>
              </li>
            </ul>

            <div className="mt-5 border-t border-line-soft pt-4">
              <p className="mb-2 flex items-center gap-1.5 text-xs font-medium text-muted"><UserCheck className="h-3.5 w-3.5" aria-hidden="true" /> Vier-Augen-Prinzip</p>
              <div className="space-y-2">
                <ApproveBtn done={approvals.first} label={`Freigabe 1 – ${ME}`} disabled={!allReviewed || unsupported || published} onClick={() => approve("first")} />
                <ApproveBtn done={approvals.second} label={`Freigabe 2 – ${SECOND}`} disabled={!approvals.first || published} onClick={() => approve("second")} />
              </div>
            </div>

            {published ? (
              <div className="mt-5 rounded-xl bg-ev-good-soft p-4 text-sm text-ev-good">
                <p className="flex items-center gap-2 font-semibold"><CheckCircle2 className="h-4 w-4" aria-hidden="true" /> Veröffentlicht (Demo)</p>
                <p className="mt-1 text-ink-soft">Version 1.0 · {kept.length} Aussagen · in der Änderungshistorie dokumentiert.</p>
              </div>
            ) : (
              <button onClick={publish} disabled={!ready}
                className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full bg-ink px-4 py-2.5 text-sm font-medium text-white hover:bg-ink/90 disabled:cursor-not-allowed disabled:bg-line disabled:text-muted">
                <Send className="h-4 w-4" aria-hidden="true" /> Veröffentlichen
              </button>
            )}
            {!ready && !published && <p className="mt-2 text-center text-xs text-muted">Erst verfügbar, wenn alle Punkte erfüllt sind.</p>}
          </div>

          {/* Vorschau */}
          <div className="card overflow-hidden">
            <div className={cn("h-1", categoryById(candidate.category).tone.dot)} aria-hidden="true" />
            <div className="p-5">
              <p className="eyebrow mb-2">Vorschau Wissenskarte</p>
              <p className="font-serif text-lg font-semibold leading-snug">{meta.title}</p>
              <p className="mt-1.5 line-clamp-3 text-sm text-ink-soft">{meta.teaser}</p>
              <div className="mt-3"><CoverageSegments coverage={candidate.coverage} category={candidate.category} size="sm" /></div>
              <p className="mt-1.5 text-xs text-muted">{candidate.coverage.outletIds.length} von 10 Quellen berichten</p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {evCounts.length ? evCounts.map(({ l, n }) => (
                  <span key={l} className="inline-flex items-center gap-1"><EvidenceBadge level={l} size="xs" short /><span className="text-xs text-muted">×{n}</span></span>
                )) : <span className="text-xs text-muted">Noch keine bestätigten Aussagen</span>}
              </div>
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}

function Req({ ok, label }: { ok: boolean; label: string }) {
  return (
    <li className="flex items-start gap-2.5">
      {ok ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-ev-good" aria-hidden="true" /> : <CircleDot className="mt-0.5 h-4 w-4 shrink-0 text-muted" aria-hidden="true" />}
      <span className={ok ? "text-ink" : "text-ink-soft"}>{label}<span className="sr-only">{ok ? " – erfüllt" : " – offen"}</span></span>
    </li>
  );
}

function ApproveBtn({ done, label, disabled, onClick }: { done: boolean; label: string; disabled: boolean; onClick: () => void }) {
  return done ? (
    <div className="flex items-center gap-2 rounded-lg bg-ev-good-soft px-3 py-2 text-xs font-medium text-ev-good">
      <CheckCircle2 className="h-4 w-4" aria-hidden="true" /> {label}
    </div>
  ) : (
    <button onClick={onClick} disabled={disabled}
      className="flex w-full items-center gap-2 rounded-lg border border-line px-3 py-2 text-left text-xs font-medium hover:bg-paper disabled:cursor-not-allowed disabled:opacity-40">
      <UserCheck className="h-4 w-4" aria-hidden="true" /> {label}
    </button>
  );
}

/* ---------- Protokoll ---------- */

function Log({ entries }: { entries: LogEntry[] }) {
  return (
    <div className="max-w-3xl">
      <h2 className="font-serif text-2xl font-semibold">Änderungshistorie</h2>
      <p className="mt-1 text-sm text-ink-soft">Jede Aktion von Pipeline und Redaktion wird protokolliert. Im Livebetrieb ist dieses Protokoll öffentlich einsehbar.</p>
      <ol className="mt-6 space-y-0 border-l border-line">
        {entries.map((e, i) => (
          <li key={i} className="relative pb-5 pl-6">
            <span className={cn("absolute -left-[5px] top-1.5 h-2.5 w-2.5 rounded-full", e.actor === "Pipeline" ? "bg-violet-accent" : e.actor === SECOND ? "bg-sky-accent" : "bg-mint-accent")} aria-hidden="true" />
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
              <time dateTime={e.at}>{formatDateTime(e.at)}</time>
              <span className="inline-flex items-center gap-1 rounded-full bg-line-soft px-2 py-px">
                {e.actor === "Pipeline" ? <Bot className="h-3 w-3" aria-hidden="true" /> : <UserCheck className="h-3 w-3" aria-hidden="true" />} {e.actor}
              </span>
              <span>· {e.target}</span>
            </div>
            <p className="mt-0.5 text-sm text-ink">{e.action}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}
