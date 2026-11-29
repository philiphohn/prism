"use client";

import {
  AlertCircle, ArrowLeft, BarChart3, BookOpen, CircleHelp, Clock, Flag, GraduationCap, Highlighter,
  History, Landmark, ListChecks, MessageSquareQuote, Newspaper, Scale, Sparkles, Users,
} from "lucide-react";
import Link from "next/link";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { categoryById, EVIDENCE, EVIDENCE_ORDER, PROVIDERS } from "@/lib/taxonomy";
import type { Claim, EvidenceLevel, Paragraph, Topic } from "@/lib/types";
import { cn, formatDate, formatDateTime, formatShortDate } from "@/lib/format";
import { CategoryBadge } from "../CategoryBadge";
import { CoverageMeter } from "../CoverageMeter";
import { EvidenceBadge, EvidenceIcon } from "../EvidenceBadge";
import { Overlay } from "../Overlay";
import { SourcePanel } from "./SourcePanel";

/* ---------- Kontext für Quellenverweise ---------- */

interface Ctx {
  topic: Topic;
  open: (id: string) => void;
  highlight: boolean;
  numberOf: (id: string) => number;
}
const SourceCtx = createContext<Ctx | null>(null);
const useSources = () => useContext(SourceCtx)!;

const HIGHLIGHT: Record<EvidenceLevel, string> = {
  "gut-belegt": "bg-ev-good-soft decoration-ev-good",
  begrenzt: "bg-ev-limited-soft decoration-ev-limited",
  umstritten: "bg-ev-contested-soft decoration-ev-contested",
  prognose: "bg-ev-forecast-soft decoration-ev-forecast",
  meinung: "bg-ev-opinion-soft decoration-ev-opinion",
};

function Cite({ id }: { id: string }) {
  const { topic, open, numberOf } = useSources();
  const s = topic.sources.find((x) => x.id === id);
  if (!s) return null;
  return (
    <button
      type="button"
      onClick={() => open(id)}
      className="ml-0.5 inline-flex -translate-y-1 items-center rounded-md border border-line bg-surface px-1 font-mono text-[11px] leading-4 text-ink-soft transition-colors hover:border-violet-accent hover:bg-violet-soft hover:text-violet-ink"
      aria-label={`Quelle ${numberOf(id)}: ${s.title} – Details öffnen`}
    >
      {numberOf(id)}
    </button>
  );
}

function ClaimSpan({ claim }: { claim: Claim }) {
  const { highlight } = useSources();
  if (!claim.evidence) return <>{claim.text}</>;
  const ev = EVIDENCE[claim.evidence];
  return (
    <>
      <span
        className={cn(
          "rounded-sm transition-colors",
          highlight && cn("px-0.5 underline decoration-2 underline-offset-4 [box-decoration-break:clone]", HIGHLIGHT[claim.evidence]),
        )}
        title={`${ev.label}: ${ev.description}`}
      >
        {claim.text}
      </span>
      {highlight && (
        <span className={cn("ml-0.5 inline-flex -translate-y-0.5 items-center rounded-full border px-1 py-px align-middle", ev.classes)}>
          <EvidenceIcon level={claim.evidence} className="h-2.5 w-2.5" />
          <span className="sr-only">{ev.label}</span>
        </span>
      )}
      {claim.sources.map((s) => <Cite key={s} id={s} />)}{" "}
    </>
  );
}

function Para({ p, className }: { p: Paragraph; className?: string }) {
  return (
    <p className={cn("text-[17px] leading-[1.75] text-ink-soft", className)}>
      {p.map((c) => <ClaimSpan key={c.id} claim={c} />)}
    </p>
  );
}

/* ---------- Abschnitte ---------- */

const SECTIONS = [
  { id: "auf-einen-blick", label: "Auf einen Blick", icon: ListChecks },
  { id: "was-ist-passiert", label: "Was ist passiert?", icon: Newspaper },
  { id: "warum-relevant", label: "Warum ist das relevant?", icon: AlertCircle },
  { id: "wissenschaft", label: "Was sagt die Wissenschaft?", icon: GraduationCap },
  { id: "zahlen", label: "Zahlen und Fakten", icon: BarChart3 },
  { id: "politik", label: "Politischer Kontext", icon: Landmark },
  { id: "perspektiven", label: "Unterschiedliche Perspektiven", icon: Users },
  { id: "offene-fragen", label: "Was wissen wir noch nicht?", icon: CircleHelp },
  { id: "quellen", label: "Quellen und Belege", icon: BookOpen },
  { id: "historie", label: "Änderungshistorie", icon: History },
] as const;

function Section({ id, children, note }: { id: (typeof SECTIONS)[number]["id"]; children: ReactNode; note?: ReactNode }) {
  const meta = SECTIONS.find((s) => s.id === id)!;
  const Icon = meta.icon;
  return (
    <section id={id} aria-labelledby={`${id}-h`} className="scroll-mt-28 border-t border-line pt-10">
      <div className="mb-5 flex items-center gap-3">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-surface shadow-[inset_0_0_0_1px_var(--color-line)]">
          <Icon className="h-4.5 w-4.5 text-ink-soft" aria-hidden="true" />
        </span>
        <h2 id={`${id}-h`} className="font-serif text-2xl font-semibold text-ink">{meta.label}</h2>
      </div>
      {note && <p className="-mt-2 mb-5 text-sm text-muted">{note}</p>}
      {children}
    </section>
  );
}

function Sparkline({ series, color }: { series: { label: string; value: number }[]; color: string }) {
  const max = Math.max(...series.map((s) => s.value));
  return (
    <div className="mt-4 flex h-20 items-end gap-2" role="img" aria-label={`Verlauf: ${series.map((s) => `${s.label}: ${s.value}`).join(", ")}`}>
      {series.map((s, i) => (
        <div key={s.label} className="flex flex-1 flex-col items-center gap-1">
          <div className={cn("w-full rounded-t-md", color, i !== series.length - 1 && "opacity-45")} style={{ height: `${Math.max(8, (s.value / max) * 64)}px` }} />
          <span className="text-[10px] text-muted">{s.label}</span>
        </div>
      ))}
    </div>
  );
}

function TableOfContents({ active }: { active: string }) {
  return (
    <nav aria-label="Inhalt dieser Wissenskarte">
      <p className="eyebrow mb-3">Inhalt</p>
      <ol className="space-y-0.5 border-l border-line">
        {SECTIONS.map((s) => (
          <li key={s.id}>
            <a
              href={`#${s.id}`}
              aria-current={active === s.id ? "location" : undefined}
              className={cn(
                "-ml-px block border-l-2 py-1.5 pl-4 text-sm transition-colors",
                active === s.id ? "border-ink font-medium text-ink" : "border-transparent text-muted hover:text-ink",
              )}
            >
              {s.label}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}

function EvidenceDistribution({ topic }: { topic: Topic }) {
  const all = [
    ...topic.whatHappened.flat(), ...topic.whyRelevant.flat(), ...topic.science.flat(),
    ...topic.perspectives.flatMap((p) => p.arguments),
  ].filter((c) => c.evidence);
  const counts = EVIDENCE_ORDER.map((l) => ({ l, n: all.filter((c) => c.evidence === l).length })).filter((x) => x.n);
  const total = all.length;
  return (
    <div>
      <div className="mb-2 flex items-baseline justify-between text-xs">
        <span className="font-medium text-ink">{total} geprüfte Aussagen</span>
        <span className="text-muted">nach Evidenzstatus</span>
      </div>
      <div className="flex h-3 overflow-hidden rounded-full" aria-hidden="true">
        {counts.map(({ l, n }) => (
          <span key={l} className={EVIDENCE[l].dot} style={{ width: `${(n / total) * 100}%` }} />
        ))}
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-ink-soft">
        {counts.map(({ l, n }) => (
          <li key={l} className="inline-flex items-center gap-1.5">
            <span className={cn("h-2 w-2 rounded-full", EVIDENCE[l].dot)} aria-hidden="true" /> {EVIDENCE[l].label}: {n}
          </li>
        ))}
      </ul>
    </div>
  );
}

function FeedbackDialog({ open, onClose, title }: { open: boolean; onClose: () => void; title: string }) {
  const [sent, setSent] = useState(false);
  useEffect(() => { if (!open) setSent(false); }, [open]);
  return (
    <Overlay open={open} onClose={onClose} title="Fehler melden oder Hinweis geben" eyebrow={<span className="eyebrow">{title}</span>}>
      {sent ? (
        <div className="py-6 text-center">
          <p className="font-serif text-xl font-semibold">Danke für Ihren Hinweis.</p>
          <p className="mt-2 text-sm text-ink-soft">Die Redaktion prüft ihn. Führt er zu einer Änderung, wird sie in der Änderungshistorie dokumentiert. (Demo – es wurde nichts übermittelt.)</p>
        </div>
      ) : (
        <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); setSent(true); }}>
          <fieldset>
            <legend className="mb-2 text-sm font-medium">Worum geht es?</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {["Sachlicher Fehler", "Quelle fehlt oder passt nicht", "Evidenzbewertung fragwürdig", "Perspektive fehlt", "Unverständlich formuliert", "Sonstiges"].map((o, i) => (
                <label key={o} className="flex cursor-pointer items-center gap-2 rounded-xl border border-line px-3 py-2 text-sm has-[:checked]:border-violet-accent has-[:checked]:bg-violet-soft">
                  <input type="radio" name="kind" defaultChecked={i === 0} className="accent-violet-ink" /> {o}
                </label>
              ))}
            </div>
          </fieldset>
          <div>
            <label htmlFor="fb-text" className="mb-1 block text-sm font-medium">Ihr Hinweis</label>
            <textarea id="fb-text" required rows={4} className="w-full rounded-xl border border-line p-3 text-sm focus:border-violet-accent focus:outline-none" placeholder="Welche Aussage betrifft es, und was ist aus Ihrer Sicht falsch oder unklar?" />
          </div>
          <button className="rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-white hover:bg-ink/90">Hinweis senden</button>
        </form>
      )}
    </Overlay>
  );
}

/* ---------- Hauptkomponente ---------- */

export function TopicView({ topic, related }: { topic: Topic; related: Topic[] }) {
  const [activeSource, setActiveSource] = useState<string | null>(null);
  const [highlight, setHighlight] = useState(false);
  const [activeSection, setActiveSection] = useState<string>(SECTIONS[0].id);
  const [feedback, setFeedback] = useState(false);
  const cat = categoryById(topic.category);

  const numberOf = useCallback((id: string) => topic.sources.findIndex((s) => s.id === id) + 1, [topic]);
  const open = useCallback((id: string) => setActiveSource(id), []);
  const closePanel = useCallback(() => setActiveSource(null), []);
  const closeFeedback = useCallback(() => setFeedback(false), []);

  const allClaims = useMemo(
    () => [...topic.whatHappened.flat(), ...topic.whyRelevant.flat(), ...topic.science.flat(), ...topic.perspectives.flatMap((p) => p.arguments)],
    [topic],
  );

  useEffect(() => {
    const els = SECTIONS.map((s) => document.getElementById(s.id)).filter(Boolean) as HTMLElement[];
    const obs = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActiveSection(visible[0].target.id);
      },
      { rootMargin: "-100px 0px -60% 0px" },
    );
    els.forEach((el) => obs.observe(el));
    return () => obs.disconnect();
  }, []);

  const source = topic.sources.find((s) => s.id === activeSource) ?? null;

  return (
    <SourceCtx.Provider value={{ topic, open, highlight, numberOf }}>
      {/* Kopfbereich */}
      <header className={cn("border-b border-line", cat.tone.soft)}>
        <div className="mx-auto max-w-7xl px-4 pb-10 pt-8 sm:px-6 md:pb-14">
          <Link href="/" className="inline-flex items-center gap-1.5 text-sm text-ink-soft hover:text-ink">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Alle Themen
          </Link>
          <div className="mt-6 grid gap-10 lg:grid-cols-[1fr_340px]">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <CategoryBadge id={topic.category} link className="bg-surface" />
                {topic.tags.map((t) => (
                  <span key={t} className="rounded-full border border-line bg-surface/70 px-2.5 py-0.5 text-xs text-ink-soft">{t}</span>
                ))}
              </div>
              <h1 className="mt-5 max-w-3xl font-serif text-4xl font-semibold leading-[1.1] tracking-tight text-ink md:text-5xl">{topic.title}</h1>
              <p className="mt-5 max-w-2xl text-lg leading-relaxed text-ink-soft md:text-xl">{topic.teaser}</p>
              <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted">
                <span className="inline-flex items-center gap-1.5"><Clock className="h-4 w-4" aria-hidden="true" /> {topic.readingMinutes} Min. Lesezeit</span>
                <span>Aktualisiert: <time dateTime={topic.updatedAt}>{formatDateTime(topic.updatedAt)}</time></span>
                <a href="#historie" className="underline underline-offset-2 hover:text-ink">Version {topic.history[0]?.version}</a>
              </div>
            </div>
            <aside className="space-y-4" aria-label="Kennzahlen zur Wissenskarte">
              <CoverageMeter coverage={topic.coverage} category={topic.category} topicTitle={topic.title} variant="full" />
              <div className="card p-5">
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-xs font-medium text-ink">Beleglage gesamt</span>
                  <EvidenceBadge level={topic.evidenceNote.level} />
                </div>
                <p className="mb-4 text-sm text-ink-soft">{topic.evidenceNote.text}</p>
                <EvidenceDistribution topic={topic} />
              </div>
            </aside>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-10 sm:px-6 lg:grid-cols-[220px_minmax(0,1fr)] xl:gap-16">
        {/* Inhaltsverzeichnis */}
        <aside className="hidden lg:block">
          <div className="sticky top-28 space-y-8">
            <TableOfContents active={activeSection} />
            <div className="rounded-xl border border-line bg-surface p-4">
              <button
                type="button"
                role="switch"
                aria-checked={highlight}
                onClick={() => setHighlight((v) => !v)}
                className="flex w-full items-center justify-between gap-3 text-left text-sm font-medium"
              >
                <span className="inline-flex items-center gap-2"><Highlighter className="h-4 w-4" aria-hidden="true" /> Evidenz markieren</span>
                <span className={cn("relative h-5 w-9 rounded-full transition-colors", highlight ? "bg-ink" : "bg-line")}>
                  <span className={cn("absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all", highlight ? "left-[18px]" : "left-0.5")} />
                </span>
              </button>
              <p className="mt-2 text-xs leading-relaxed text-muted">Hebt jede Aussage farblich nach ihrem Evidenzstatus hervor.</p>
            </div>
            <button onClick={() => setFeedback(true)} className="inline-flex items-center gap-2 text-sm text-ink-soft hover:text-ink">
              <Flag className="h-4 w-4" aria-hidden="true" /> Fehler melden
            </button>
          </div>
        </aside>

        <article className="min-w-0 max-w-3xl space-y-12">
          {/* Mobile-Steuerung */}
          <div className="flex flex-wrap items-center gap-3 lg:hidden">
            <button
              type="button"
              role="switch"
              aria-checked={highlight}
              onClick={() => setHighlight((v) => !v)}
              className={cn("inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm", highlight ? "border-ink bg-ink text-white" : "border-line bg-surface")}
            >
              <Highlighter className="h-4 w-4" aria-hidden="true" /> Evidenz markieren
            </button>
            <button onClick={() => setFeedback(true)} className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3.5 py-1.5 text-sm">
              <Flag className="h-4 w-4" aria-hidden="true" /> Fehler melden
            </button>
          </div>

          <section id="auf-einen-blick" aria-labelledby="auf-einen-blick-h" className="scroll-mt-28">
            <div className="prism-wash rounded-2xl border border-line bg-surface p-6 md:p-8">
              <h2 id="auf-einen-blick-h" className="flex items-center gap-2 font-serif text-2xl font-semibold">
                <Sparkles className="h-5 w-5 text-violet-ink" aria-hidden="true" /> Auf einen Blick
              </h2>
              <ul className="mt-5 space-y-3.5">
                {topic.atAGlance.map((a, i) => (
                  <li key={i} className="flex gap-3 text-[17px] leading-relaxed text-ink">
                    <span className={cn("mt-2.5 h-2 w-2 shrink-0 rounded-full", cat.tone.dot)} aria-hidden="true" />
                    {a}
                  </li>
                ))}
              </ul>
            </div>
          </section>

          <Section id="was-ist-passiert">
            <div className="space-y-4">{topic.whatHappened.map((p, i) => <Para key={i} p={p} />)}</div>
          </Section>

          <Section id="warum-relevant">
            <div className="space-y-4">{topic.whyRelevant.map((p, i) => <Para key={i} p={p} />)}</div>
          </Section>

          <Section id="wissenschaft" note={<>Wissenschaftliche Publikationen, recherchiert über {PROVIDERS.OpenAlex.label}.</>}>
            <div className="space-y-4">{topic.science.map((p, i) => <Para key={i} p={p} />)}</div>
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              {topic.sources.filter((s) => s.provider === "OpenAlex").map((s) => (
                <button key={s.id} onClick={() => open(s.id)} className="card group flex flex-col gap-2 p-4 text-left transition-colors hover:border-mint-line hover:bg-mint-soft/40">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs text-muted">[{numberOf(s.id)}]</span>
                    <EvidenceBadge level={s.evidence} size="xs" />
                  </div>
                  <span className="text-sm font-medium leading-snug text-ink group-hover:underline">{s.title}</span>
                  <span className="text-xs text-muted">{s.institution} · {formatShortDate(s.date)}</span>
                </button>
              ))}
            </div>
          </Section>

          <Section id="zahlen" note={<>Amtliche Statistiken, u. a. von {PROVIDERS.Destatis.label}. Alle Werte im Prototyp sind Demo-Werte.</>}>
            <div className="grid gap-4 sm:grid-cols-2">
              {topic.facts.map((f) => (
                <div key={f.label} className="card flex flex-col p-5">
                  <div className="flex items-start justify-between gap-3">
                    <span className="text-sm text-ink-soft">{f.label}</span>
                    <span className="shrink-0 rounded-full bg-ev-limited-soft px-2 py-px text-[11px] font-medium text-ev-limited">Demo-Wert</span>
                  </div>
                  <div className="mt-2 font-serif text-4xl font-semibold tracking-tight text-ink">
                    {f.value}{f.unit && <span className="ml-1.5 font-sans text-base font-normal text-muted">{f.unit}</span>}
                  </div>
                  {f.series && <Sparkline series={f.series} color={cat.tone.dot} />}
                  <p className="mt-3 text-xs leading-relaxed text-muted">{f.note}</p>
                  <button onClick={() => open(f.sourceId)} className="mt-3 self-start text-xs font-medium text-ink-soft underline underline-offset-2 hover:text-ink">
                    Quelle [{numberOf(f.sourceId)}] ansehen
                  </button>
                </div>
              ))}
            </div>
          </Section>

          <Section id="politik" note={<>Parlamentarische Vorgänge, u. a. aus {PROVIDERS["Bundestag-DIP"].label}.</>}>
            <ol className="relative space-y-5 border-l border-line pl-6">
              {topic.political.map((p, i) => (
                <li key={i} className="relative">
                  <span className="absolute -left-[31px] top-1.5 h-3 w-3 rounded-full border-2 border-surface bg-violet-accent ring-1 ring-violet-line" aria-hidden="true" />
                  <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
                    <time dateTime={p.date}>{formatDate(p.date)}</time>
                    <span className="rounded-full bg-violet-soft px-2 py-px font-medium text-violet-ink">{p.kind}</span>
                    <span>· {p.status}</span>
                  </div>
                  <p className="mt-1 font-medium text-ink">
                    {p.title} <Cite id={p.sourceId} />
                  </p>
                </li>
              ))}
            </ol>
          </Section>

          <Section id="perspektiven">
            <div className="mb-5 flex gap-3 rounded-xl bg-paper p-4 text-sm text-ink-soft ring-1 ring-line">
              <Scale className="mt-0.5 h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
              <p>{topic.perspectivesIntro} <span className="text-muted">Wissenschaftlich nicht gleichwertige Positionen werden nicht künstlich gleich gewichtet.</span></p>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              {topic.perspectives.map((p) => (
                <div key={p.id} className={cn("card flex flex-col p-5", p.weightNote && "border-dashed md:col-span-2")}>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="font-serif text-lg font-semibold">{p.label}</h3>
                      <p className="text-xs text-muted">{p.holders}</p>
                    </div>
                    <MessageSquareQuote className="h-5 w-5 shrink-0 text-line" aria-hidden="true" />
                  </div>
                  <p className="mt-3 text-[15px] leading-relaxed text-ink-soft">{p.summary}</p>
                  <ul className="mt-3 space-y-2">
                    {p.arguments.map((a) => (
                      <li key={a.id} className="flex gap-2 text-sm leading-relaxed text-ink-soft">
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-muted/50" aria-hidden="true" />
                        <span><ClaimSpan claim={a} />{a.evidence && !highlight && <EvidenceBadge level={a.evidence} size="xs" short className="ml-1 align-middle" />}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-auto flex items-center gap-2 border-t border-line-soft pt-3 text-xs text-muted">
                    Stützung durch Evidenz: <EvidenceBadge level={p.support} size="xs" />
                  </div>
                  {p.weightNote && (
                    <p className="mt-3 rounded-lg bg-ev-contested-soft p-3 text-xs leading-relaxed text-ev-contested">
                      <strong>Gewichtungshinweis:</strong> {p.weightNote}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </Section>

          <Section id="offene-fragen">
            <ul className="space-y-3">
              {topic.unknowns.map((u) => (
                <li key={u} className="flex gap-3 rounded-xl border border-dashed border-line bg-surface p-4 text-[15px] leading-relaxed text-ink-soft">
                  <CircleHelp className="mt-0.5 h-5 w-5 shrink-0 text-ev-forecast" aria-hidden="true" /> {u}
                </li>
              ))}
            </ul>
          </Section>

          <Section id="quellen" note="Jede zentrale Aussage verweist auf eine konkrete Quelle. Klicken Sie auf einen Eintrag für Details, Textstelle und Bewertung.">
            <ol className="divide-y divide-line-soft overflow-hidden rounded-2xl border border-line bg-surface">
              {topic.sources.map((s, i) => {
                const p = PROVIDERS[s.provider];
                return (
                  <li key={s.id}>
                    <button onClick={() => open(s.id)} className="flex w-full items-start gap-4 p-4 text-left transition-colors hover:bg-paper">
                      <span className="mt-0.5 font-mono text-xs text-muted">[{i + 1}]</span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-medium leading-snug text-ink">{s.title}</span>
                        <span className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-muted">
                          <span className={cn("rounded-full px-2 py-px font-medium", p.classes)}>{p.label}</span>
                          {s.institution} · {formatShortDate(s.date)}
                        </span>
                      </span>
                      <EvidenceBadge level={s.evidence} size="xs" short className="shrink-0" />
                    </button>
                  </li>
                );
              })}
            </ol>
          </Section>

          <Section id="historie" note="Jede Änderung wird mit Grund dokumentiert. Nichts wird stillschweigend korrigiert.">
            <ol className="space-y-4">
              {topic.history.map((h) => (
                <li key={h.version} className="card flex gap-4 p-4">
                  <span className="flex h-10 w-12 shrink-0 items-center justify-center rounded-lg bg-paper font-mono text-sm text-ink-soft">v{h.version}</span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
                      <span className={cn("rounded-full px-2 py-px font-medium",
                        h.type === "Korrektur" ? "bg-ev-contested-soft text-ev-contested" : h.type === "Neubewertung" ? "bg-ev-limited-soft text-ev-limited" : h.type === "Erstveröffentlichung" ? "bg-ev-good-soft text-ev-good" : "bg-sky-soft text-sky-ink")}>
                        {h.type}
                      </span>
                      <time dateTime={h.date}>{formatDateTime(h.date)}</time> · {h.editor}
                    </div>
                    <p className="mt-1.5 text-sm font-medium text-ink">{h.description}</p>
                    <p className="mt-0.5 text-sm text-ink-soft"><span className="text-muted">Grund:</span> {h.reason}</p>
                  </div>
                </li>
              ))}
            </ol>
          </Section>

          {related.length > 0 && (
            <section className="border-t border-line pt-10" aria-labelledby="weiter-h">
              <h2 id="weiter-h" className="eyebrow mb-4">Weitere Themen</h2>
              <div className="grid gap-3 sm:grid-cols-3">
                {related.map((r) => {
                  const rc = categoryById(r.category);
                  return (
                    <Link key={r.slug} href={`/thema/${r.slug}`} className="card group p-4 hover:border-ink/20">
                      <span className={cn("mb-3 block h-1 w-8 rounded-full", rc.tone.dot)} aria-hidden="true" />
                      <span className="text-xs text-muted">{rc.label}</span>
                      <span className="mt-1 block font-serif font-semibold leading-snug group-hover:underline">{r.title}</span>
                    </Link>
                  );
                })}
              </div>
            </section>
          )}
        </article>
      </div>

      <SourcePanel
        source={source}
        number={source ? numberOf(source.id) : 0}
        citedBy={source ? allClaims.filter((c) => c.sources.includes(source.id)) : []}
        onClose={closePanel}
      />
      <FeedbackDialog open={feedback} onClose={closeFeedback} title={topic.title} />
    </SourceCtx.Provider>
  );
}
