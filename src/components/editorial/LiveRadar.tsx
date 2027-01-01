"use client";

import { AlertTriangle, BookOpen, Bot, ChevronDown, CircleCheck, CircleX, ExternalLink, Link2, Radio, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { CATEGORIES, PROVIDERS } from "@/lib/taxonomy";
import type { CategoryId } from "@/lib/types";
import type { RadarData, RadarOutlet, RadarSource, RadarTopic } from "@/lib/radar";
import { cn, formatDateTime, formatDayTime, formatShortDate } from "@/lib/format";
import { CategoryBadge } from "../CategoryBadge";
import { CoverageSegments } from "../CoverageMeter";

const OFF_TOPIC_LABEL: Record<string, string> = {
  sport: "Sport",
  unterhaltung: "Unterhaltung",
  ratgeber: "Ratgeber & Service",
};

type CategoryFilter = "alle" | CategoryId | "ohne";

const WORK_TYPE: Record<string, string> = {
  article: "Fachartikel",
  review: "Übersichtsarbeit",
  "book-chapter": "Buchkapitel",
  report: "Bericht",
};

const NEW_HOURS = 6;

function hoursBetween(a: string, b: string) {
  return (new Date(b).getTime() - new Date(a).getTime()) / 3_600_000;
}

function shortUrl(url: string) {
  const u = new URL(url);
  let path = u.pathname;
  try {
    path = decodeURI(path); // „%C3%BC“ → „ü“
  } catch { /* ungültige Kodierung: unverändert anzeigen */ }
  return u.hostname.replace(/^www\./, "") + path;
}

export function LiveRadar({ data, stale = false }: { data: RadarData; stale?: boolean }) {
  const core = data.outlets.filter((o) => o.group === "kern");
  const test = data.outlets.filter((o) => o.group === "test");
  const byId = useMemo(() => new Map(data.outlets.map((o) => [o.id, o])), [data.outlets]);

  const [category, setCategory] = useState<CategoryFilter>("alle");
  const [hideOffTopic, setHideOffTopic] = useState(true);
  const [minOutlets, setMinOutlets] = useState(3);

  const visible = data.topics.filter((t) => {
    if (hideOffTopic && t.offTopic) return false;
    if (t.coverage.outletIds.length < minOutlets) return false;
    if (category === "ohne") return !t.category;
    return category === "alle" || t.category === category;
  });

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="eyebrow flex items-center gap-2"><Radio className="h-3.5 w-3.5" aria-hidden="true" /> Interner Bereich · Live-Daten</p>
          <h1 className="mt-2 font-serif text-4xl font-semibold">Live-Themenradar</h1>
          <p className="mt-1 max-w-2xl text-ink-soft">
            Echte Abrufe der {core.length} Kernquellen. Ähnliche Artikel werden automatisch zu Themen gebündelt, ohne externen KI-Dienst.{" "}
            <strong className="text-ink">Nichts davon ist redaktionell geprüft.</strong>
          </p>
        </div>
        <Link href="/redaktion" className="text-sm text-ink-soft hover:text-ink">← Zur Redaktion (Demo)</Link>
      </div>

      <div className="mt-5 flex gap-3 rounded-xl border border-ev-limited/20 bg-ev-limited-soft p-4 text-sm text-ink-soft">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-ev-limited" aria-hidden="true" />
        <p>
          Anders als der übrige Prototyp zeigt diese Seite <strong className="text-ink">echte Daten</strong>. Die Themenbezeichnungen
          entstehen automatisch aus Schlagworten. Überschriften und Teaser der Medien zeigen wir nicht, nur Links. Die Auswahl der
          Quellen ist ein Arbeitsstand und noch nicht beschlossen.
        </p>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_320px]">
        <div className="min-w-0">
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-serif text-2xl font-semibold">Erkannte Themen</h2>
            <span className="text-sm text-muted">
              Stand {formatDateTime(data.generatedAt)}
              {stale && <strong className="font-medium text-ev-limited"> (veraltet, der Abruf läuft nicht)</strong>}
              {" "}· letzte {data.windowHours} Std. · {data.stats.items.toLocaleString("de-DE")} Artikel
            </span>
          </div>

          <Filters
            category={category} setCategory={setCategory}
            hideOffTopic={hideOffTopic} setHideOffTopic={setHideOffTopic}
            minOutlets={minOutlets} setMinOutlets={setMinOutlets} maxOutlets={core.length}
          />

          <p className="mb-3 mt-4 text-sm text-muted" role="status">
            {visible.length} {visible.length === 1 ? "Thema" : "Themen"}
          </p>
          {visible.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-line p-10 text-center text-ink-soft">
              Keine Themen für diese Auswahl.
            </div>
          ) : (
            <ul className="space-y-3">
              {visible.map((t) => (
                <TopicCard key={t.id} topic={t} core={core} byId={byId} generatedAt={data.generatedAt} />
              ))}
            </ul>
          )}
        </div>

        <aside className="space-y-4">
          <SourceStatus title="Kernquellen" outlets={core} />
          {test.length > 0 && <SourceStatus title="Testgruppe" outlets={test} note="Zählt nicht zur Medienabdeckung." compact />}
          <div className="card p-5">
            <h3 className="flex items-center gap-2 font-semibold"><ShieldCheck className="h-4 w-4 text-ev-good" aria-hidden="true" /> So funktioniert der Abruf</h3>
            <ul className="mt-3 space-y-2 text-sm text-ink-soft">
              <li>• Nur offizielle RSS-Feeds und News-Sitemaps, alle 10 bis 30 Minuten, mit bedingten Requests.</li>
              <li>• robots.txt wird beachtet. Eigener User-Agent: <code className="break-all text-xs">{data.userAgent}</code></li>
              <li>• Gespeichert werden Überschrift, URL, Zeitstempel und Schlagworte. Keine Teaser, keine Volltexte, keine Artikelseiten.</li>
              {data.stats.semantic ? (
                <li>• Gebündelt wird über gemeinsame Begriffe und die Bedeutung der Überschriften. Die Bedeutung berechnet ein kleines offenes Sprachmodell im Abruf selbst, kein externer KI-Dienst. Quellen mit Lizenzvorbehalt gegen KI werden nur über Begriffe zugeordnet.</li>
              ) : (
                <li>• Gebündelt wird über gemeinsame Begriffe, ohne Sprachmodell.</li>
              )}
              <li>• Jede Quelle zählt pro Thema einmal. Schraffiert: Die Artikel beruhen vermutlich auf einer Agenturmeldung.</li>
              <li>• Für die 40 meistbeachteten Themen werden mit den Begriffen der Bezeichnung passende Vorgänge im Bundestag-DIP und Fachliteratur bei OpenAlex gesucht.</li>
              <li>• Einträge werden nach 14 Tagen gelöscht.</li>
            </ul>
          </div>
          <div className="card p-5">
            <h3 className="font-semibold">Grenzen</h3>
            <ul className="mt-3 space-y-2 text-sm text-ink-soft">
              <li>• Bezeichnungen sind unbearbeitet und manchmal holprig.</li>
              <li>• Lose verwandte Artikel können im selben Thema landen.</li>
              <li>• Medien mit News-Sitemap werden vollständiger erfasst als Medien mit nur einem Feed.</li>
              <li>• Die Agenturerkennung ist eine Heuristik.</li>
              <li>• Fachquellen werden nur über Stichwörter gefunden. Viele Treffer passen nicht genau; sie sind Vorschläge für die Redaktion.</li>
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}

function Filters({ category, setCategory, hideOffTopic, setHideOffTopic, minOutlets, setMinOutlets, maxOutlets }: {
  category: CategoryFilter; setCategory: (c: CategoryFilter) => void;
  hideOffTopic: boolean; setHideOffTopic: (v: boolean) => void;
  minOutlets: number; setMinOutlets: (n: number) => void; maxOutlets: number;
}) {
  const options: { id: CategoryFilter; label: string }[] = [
    { id: "alle", label: "Alle" },
    ...CATEGORIES.map((c) => ({ id: c.id as CategoryFilter, label: c.label })),
    { id: "ohne", label: "Ohne Kategorie" },
  ];
  return (
    <div className="card flex flex-col gap-3 p-4">
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Kategorie">
        {options.map((o) => (
          <button
            key={o.id}
            type="button"
            aria-pressed={category === o.id}
            onClick={() => setCategory(o.id)}
            className={cn(
              "rounded-full border px-3 py-1 text-xs",
              category === o.id ? "border-ink bg-ink text-white" : "border-line text-ink-soft hover:bg-paper",
            )}
          >
            {o.label}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-ink-soft">
        <label className="inline-flex items-center gap-2">
          <input type="checkbox" checked={hideOffTopic} onChange={(e) => setHideOffTopic(e.target.checked)} className="h-4 w-4 accent-ink" />
          Sport, Unterhaltung und Ratgeber ausblenden
        </label>
        <label className="inline-flex items-center gap-2">
          mindestens
          <select value={minOutlets} onChange={(e) => setMinOutlets(Number(e.target.value))} className="rounded-lg border border-line bg-surface px-2 py-1 text-sm">
            {Array.from({ length: maxOutlets - 1 }, (_, i) => i + 2).map((n) => (
              <option key={n} value={n}>{n}</option>
            ))}
          </select>
          von {maxOutlets} Kernquellen
        </label>
      </div>
    </div>
  );
}

function TopicCard({ topic: t, core, byId, generatedAt }: {
  topic: RadarTopic; core: RadarOutlet[]; byId: Map<string, RadarOutlet>; generatedAt: string;
}) {
  const [open, setOpen] = useState(false);
  const n = t.coverage.outletIds.length;
  const isNew = hoursBetween(t.firstSeen, generatedAt) <= NEW_HOURS;
  const agencyIds = new Set(t.coverage.agencyClusters.flatMap((c) => c.outletIds));
  const independent = t.coverage.outletIds.filter((id) => !agencyIds.has(id)).length;
  const grouped = [...core.map((o) => o.id), ...t.testOutletIds]
    .map((id) => ({ outlet: byId.get(id), articles: t.articles.filter((a) => a.sourceId === id) }))
    .filter((g) => g.outlet && g.articles.length > 0);

  return (
    <li className="card p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            {t.category ? (
              <CategoryBadge id={t.category} />
            ) : (
              <span className="rounded-full border border-line px-2.5 py-0.5 text-xs text-muted">
                {t.offTopic ? OFF_TOPIC_LABEL[t.offTopic] ?? t.offTopic : "ohne Kategorie"}
              </span>
            )}
            {isNew && <span className="rounded-full bg-violet-soft px-2 py-0.5 text-xs font-medium text-violet-ink">neu</span>}
          </div>
          <h3 className="mt-2 font-serif text-xl font-semibold">{t.label}</h3>
          <p className="mt-1 text-sm text-muted">
            {t.articleCount} Artikel · erstmals {formatDayTime(t.firstSeen)} · zuletzt {formatDayTime(t.lastSeen)}
          </p>
        </div>
        <div className="flex items-baseline gap-2 sm:block sm:text-right">
          <div className="font-serif text-2xl font-semibold">{n}/{core.length}</div>
          <div className="text-xs text-muted">{independent} eigenständig</div>
        </div>
      </div>

      <div className="mt-4" role="img" aria-label={`Berichtet: ${t.coverage.outletIds.map((id) => byId.get(id)?.name).join(", ")}`}>
        <CoverageSegments coverage={t.coverage} category={t.category} outlets={core} />
        <div className="mt-1 flex justify-between text-[11px] text-muted" aria-hidden="true">
          <span>{core[0]?.name}</span>
          <span>politisches Spektrum</span>
          <span>{core[core.length - 1]?.name}</span>
        </div>
      </div>

      {t.coverage.agencyClusters.length > 0 && (
        <p className="mt-2 flex items-start gap-1.5 text-xs text-ev-limited">
          <Link2 className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          {t.coverage.agencyClusters.map((a) => `${a.outletIds.map((id) => byId.get(id)?.name ?? id).join(", ")}: ${a.agency}`).join(" · ")}
        </p>
      )}
      {t.testOutletIds.length > 0 && (
        <p className="mt-2 text-xs text-muted">
          Auch in der Testgruppe: {t.testOutletIds.map((id) => byId.get(id)?.name ?? id).join(", ")}
        </p>
      )}

      {t.knowledge && <Knowledge sources={t.knowledge.sources} queries={t.knowledge.queries} />}
      {t.draft && (
        <Link
          href={`/redaktion/live/entwurf/${t.draft.id}`}
          className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-violet-soft px-3 py-1 text-xs font-medium text-violet-ink hover:brightness-95"
        >
          <Bot className="h-3.5 w-3.5" aria-hidden="true" />
          {t.draft.claims ? `KI-Entwurf prüfen (${t.draft.claims} Aussagen, ungeprüft)` : "KI: keine passende Fachquelle"}
        </Link>
      )}

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={`artikel-${t.id}`}
        className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-ink-soft hover:text-ink"
      >
        <ChevronDown className={cn("h-4 w-4 transition-transform", open && "rotate-180")} aria-hidden="true" />
        {open ? "Artikel ausblenden" : `Artikel anzeigen (${t.articleCount})`}
      </button>
      {/* erst beim Aufklappen rendern: hält die Seite bei vielen Themen klein */}
      {open && (
        <div id={`artikel-${t.id}`} className="mt-3 space-y-3 border-t border-line-soft pt-3">
          {grouped.map(({ outlet, articles }) => (
            <div key={outlet!.id}>
              <p className="text-xs font-medium text-ink">
                {outlet!.name}
                {outlet!.group === "test" && <span className="ml-1 font-normal text-muted">(Testgruppe)</span>}
              </p>
              <ul className="mt-1 space-y-1">
                {articles.map((a) => (
                  <li key={a.url} className="flex min-w-0 items-baseline gap-2 text-xs">
                    <span className="shrink-0 tabular-nums text-muted">{formatDayTime(a.ts)}</span>
                    <a href={a.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-w-0 items-center gap-1 text-ink-soft underline-offset-2 hover:text-ink hover:underline">
                      <span className="truncate">{shortUrl(a.url)}</span>
                      <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                      <span className="sr-only">(öffnet {outlet!.name} in neuem Tab)</span>
                    </a>
                    {a.agency && <span className="shrink-0 rounded bg-ev-limited-soft px-1 text-[11px] text-ev-limited">{a.agency}</span>}
                  </li>
                ))}
              </ul>
              {(t.articleCounts?.[outlet!.id] ?? 0) > articles.length && (
                <p className="mt-1 text-xs text-muted">… und {t.articleCounts![outlet!.id] - articles.length} weitere</p>
              )}
            </div>
          ))}
        </div>
      )}
    </li>
  );
}

function Knowledge({ sources, queries }: { sources: RadarSource[]; queries: Record<string, string> }) {
  return (
    <div className="mt-4 rounded-xl bg-paper p-3">
      <p className="flex items-center gap-1.5 text-xs font-medium text-ink-soft">
        <BookOpen className="h-3.5 w-3.5" aria-hidden="true" /> Fachquellen
        <span className="font-normal text-muted">· automatisch gefunden, ungeprüft</span>
      </p>
      {sources.length === 0 ? (
        <p className="mt-1.5 text-xs text-muted">Keine passenden Treffer.</p>
      ) : (
        <ul className="mt-2 space-y-1.5">
          {sources.map((s) => (
            <li key={s.url} className="flex min-w-0 items-start gap-2 text-xs">
              <span className={cn("shrink-0 whitespace-nowrap rounded px-1.5 py-px font-medium", PROVIDERS[s.provider].classes)}>
                {s.provider}
              </span>
              <a href={s.url} target="_blank" rel="noopener noreferrer" className="min-w-0 flex-1 text-ink-soft underline-offset-2 hover:text-ink hover:underline">
                <span className="line-clamp-2">{s.title}</span>
              </a>
              <span className="hidden shrink-0 text-right text-muted sm:block">
                {[WORK_TYPE[s.kind] ?? s.kind, s.date && (s.date.length === 4 ? s.date : formatShortDate(s.date))].filter(Boolean).join(" · ")}
              </span>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-2 text-[11px] text-muted">
        Gesucht: {Object.entries(queries).map(([provider, q]) => `${provider} „${q}“`).join(" · ")}
      </p>
    </div>
  );
}

function SourceStatus({ title, outlets, note, compact = false }: { title: string; outlets: RadarOutlet[]; note?: string; compact?: boolean }) {
  return (
    <div className="card p-5">
      <h3 className="font-semibold">{title}</h3>
      {note && <p className="mt-1 text-xs text-muted">{note}</p>}
      <ul className="mt-3 divide-y divide-line-soft">
        {outlets.map((o) => {
          const s = o.status;
          const ok = s?.ok ?? false;
          return (
            <li key={o.id} className="flex items-start gap-2 py-2 text-sm">
              {ok ? (
                <CircleCheck className="mt-0.5 h-4 w-4 shrink-0 text-ev-good" aria-label="Abruf in Ordnung" />
              ) : (
                <CircleX className="mt-0.5 h-4 w-4 shrink-0 text-ev-contested" aria-label="Abruf mit Fehler" />
              )}
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="truncate font-medium text-ink">{o.name}</span>
                  <span className="shrink-0 text-xs tabular-nums text-muted">{s?.itemsInWindow ?? 0} Artikel</span>
                </div>
                <p className="text-xs text-muted">
                  {o.spectrum}{s?.lastFetch ? ` · Abruf ${formatDayTime(s.lastFetch)}` : " · noch nicht abgerufen"}
                </p>
                {!o.llmAllowed && <p className="text-xs text-ev-limited">Keine Verarbeitung durch Sprachmodelle (Lizenzvorbehalt)</p>}
                {o.note && <p className={cn("text-xs text-muted", compact && "line-clamp-2")} title={compact ? o.note : undefined}>{o.note}</p>}
                {s?.errors.map((e) => <p key={e} className="break-all text-xs text-ev-contested">{e}</p>)}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
