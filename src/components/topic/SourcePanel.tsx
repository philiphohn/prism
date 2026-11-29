"use client";

import { Building2, CalendarDays, ExternalLink, FileText, FlaskConical, Quote, User } from "lucide-react";
import { EVIDENCE, PROVIDERS } from "@/lib/taxonomy";
import type { Claim, KnowledgeSource } from "@/lib/types";
import { cn, formatDate } from "@/lib/format";
import { EvidenceBadge, EvidenceIcon } from "../EvidenceBadge";
import { Overlay } from "../Overlay";

export function SourcePanel({
  source,
  number,
  citedBy,
  onClose,
}: {
  source: KnowledgeSource | null;
  number: number;
  citedBy: Claim[];
  onClose: () => void;
}) {
  if (!source) return <Overlay open={false} onClose={onClose} title="" variant="panel">{null}</Overlay>;
  const p = PROVIDERS[source.provider];
  const ev = EVIDENCE[source.evidence];

  return (
    <Overlay
      open
      onClose={onClose}
      variant="panel"
      eyebrow={
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-md bg-ink px-1.5 py-0.5 font-mono text-xs text-white">[{number}]</span>
          <span className={cn("rounded-full px-2 py-0.5 text-xs font-medium", p.classes)}>{p.label}</span>
          <span className="text-xs text-muted">{source.kind}</span>
        </div>
      }
      title={source.title}
      footer={
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-center gap-1.5 text-xs text-muted">
            <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" /> Demo: Link führt zur Suche bzw. Startseite des Anbieters.
          </p>
          <a
            href={source.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 rounded-full bg-ink px-4 py-2 text-sm font-medium text-white hover:bg-ink/90"
          >
            Originaldokument öffnen <ExternalLink className="h-4 w-4" aria-hidden="true" />
          </a>
        </div>
      }
    >
      <dl className="grid gap-3 text-sm sm:grid-cols-2">
        <div className="flex gap-2.5">
          <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
          <div><dt className="text-xs text-muted">Institution</dt><dd className="text-ink">{source.institution}</dd></div>
        </div>
        <div className="flex gap-2.5">
          <CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
          <div><dt className="text-xs text-muted">Veröffentlicht</dt><dd className="text-ink">{formatDate(source.date)}</dd></div>
        </div>
        <div className="flex gap-2.5 sm:col-span-2">
          <User className="mt-0.5 h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
          <div><dt className="text-xs text-muted">Autor:in / Herausgeber</dt><dd className="text-ink">{source.author}</dd></div>
        </div>
        <div className="flex gap-2.5 sm:col-span-2">
          <FileText className="mt-0.5 h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
          <div><dt className="text-xs text-muted">Quellentyp</dt><dd className="text-ink">{source.kind} · {p.description}</dd></div>
        </div>
      </dl>

      <section className="mt-6">
        <h3 className="eyebrow mb-2">Konkrete Textstelle</h3>
        <blockquote className="relative rounded-xl border-l-4 border-violet-accent bg-violet-soft/60 py-4 pl-5 pr-4 font-serif text-[17px] leading-relaxed text-ink">
          <Quote className="absolute right-3 top-3 h-5 w-5 text-violet-accent/50" aria-hidden="true" />
          {source.excerpt}
        </blockquote>
      </section>

      <section className="mt-6">
        <h3 className="eyebrow mb-2">Evidenzstatus</h3>
        <div className={cn("rounded-xl border p-4", ev.classes)}>
          <div className="flex items-center gap-2 font-semibold">
            <EvidenceIcon level={source.evidence} className="h-4 w-4" /> {ev.label}
          </div>
          <p className="mt-1 text-sm text-ink-soft">{ev.description}</p>
        </div>
        <h4 className="mt-4 text-sm font-semibold text-ink">Erläuterung der Bewertung</h4>
        <p className="mt-1 text-sm leading-relaxed text-ink-soft">{source.rationale}</p>
      </section>

      {citedBy.length > 0 && (
        <section className="mt-6">
          <h3 className="eyebrow mb-2">Belegt in dieser Wissenskarte</h3>
          <ul className="space-y-2">
            {citedBy.map((c) => (
              <li key={c.id} className="rounded-xl bg-paper p-3 text-sm text-ink-soft">
                <span className="mb-1 block">{c.evidence && <EvidenceBadge level={c.evidence} size="xs" />}</span>
                „{c.text.trim()}“
              </li>
            ))}
          </ul>
        </section>
      )}
    </Overlay>
  );
}
