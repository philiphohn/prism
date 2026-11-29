import { ArrowRight, BookOpen, Clock, GraduationCap } from "lucide-react";
import Link from "next/link";
import { categoryById } from "@/lib/taxonomy";
import type { Topic } from "@/lib/types";
import { cn, formatDateTime, formatRelative } from "@/lib/format";
import { CategoryBadge } from "./CategoryBadge";
import { CoverageMeter } from "./CoverageMeter";
import { EvidenceBadge } from "./EvidenceBadge";

export const scienceCount = (t: Topic) => t.sources.filter((s) => s.provider === "OpenAlex").length;

export function KnowledgeCard({ topic, featured = false }: { topic: Topic; featured?: boolean }) {
  const tone = categoryById(topic.category).tone;
  return (
    <article
      className={cn(
        "card group relative flex flex-col overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_40px_-16px_rgba(28,30,38,0.18)]",
        featured && "md:col-span-2",
      )}
    >
      <div className={cn("h-1", tone.dot)} aria-hidden="true" />
      <div className={cn("flex flex-1 flex-col p-6", featured && "md:p-8")}>
        <div className="mb-4 flex items-center justify-between gap-3">
          <CategoryBadge id={topic.category} link />
          <time dateTime={topic.updatedAt} title={`Aktualisiert: ${formatDateTime(topic.updatedAt)}`} className="text-xs text-muted">
            aktualisiert {formatRelative(topic.updatedAt)}
          </time>
        </div>

        <h3 className={cn("font-serif font-semibold leading-snug text-ink", featured ? "text-2xl md:text-[1.9rem]" : "text-xl")}>
          <Link href={`/thema/${topic.slug}`} className="after:absolute after:inset-0 focus-visible:outline-none group-focus-within:underline">
            {topic.title}
          </Link>
        </h3>
        <p className={cn("mt-3 leading-relaxed text-ink-soft", featured ? "text-base md:text-lg" : "text-[15px]")}>{topic.teaser}</p>

        <div className={cn("mt-4 rounded-xl px-4 py-3 text-sm", tone.soft)}>
          <span className={cn("font-semibold", tone.ink)}>Warum relevant? </span>
          <span className="text-ink-soft">{topic.relevance}</span>
        </div>

        <div className="mt-auto pt-5">
          <CoverageMeter coverage={topic.coverage} category={topic.category} topicTitle={topic.title} />
          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line-soft pt-4 text-xs text-muted">
            <span className="inline-flex items-center gap-1.5"><Clock className="h-3.5 w-3.5" aria-hidden="true" />{topic.readingMinutes} Min. Lesezeit</span>
            <span className="inline-flex items-center gap-1.5"><GraduationCap className="h-3.5 w-3.5" aria-hidden="true" />{scienceCount(topic)} wiss. Quellen</span>
            <span className="inline-flex items-center gap-1.5"><BookOpen className="h-3.5 w-3.5" aria-hidden="true" />{topic.sources.length} Belege</span>
          </div>
          <div className="mt-3 flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2">
              <span className="sr-only">Beleglage:</span>
              <EvidenceBadge level={topic.evidenceNote.level} />
              <span className="hidden truncate text-xs text-muted sm:inline">{topic.evidenceNote.text}</span>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-ink" aria-hidden="true" />
          </div>
        </div>
      </div>
    </article>
  );
}
