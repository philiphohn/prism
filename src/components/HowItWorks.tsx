import { ArrowDown, BarChart3, Bot, GraduationCap, Landmark, Newspaper, ShieldCheck, Sparkles } from "lucide-react";
import Link from "next/link";
import { NEWS_OUTLETS } from "@/config/news-sources";
import { PrismMark } from "./PrismLogo";

function Arrow() {
  return (
    <div className="flex justify-center py-2.5 text-muted" aria-hidden="true">
      <ArrowDown className="h-4 w-4" />
    </div>
  );
}

function Step({ n, title, text, icon: Icon, tone }: { n: number; title: string; text: string; icon: typeof Bot; tone: string }) {
  return (
    <div className="card flex items-start gap-4 p-5">
      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${tone}`}>
        <Icon className="h-5 w-5" aria-hidden="true" />
      </span>
      <div>
        <div className="text-xs font-medium text-muted">Schritt {n}</div>
        <h3 className="font-semibold text-ink">{title}</h3>
        <p className="mt-1 text-sm leading-relaxed text-ink-soft">{text}</p>
      </div>
    </div>
  );
}

/** Visualisierung des zentralen Funktionsprinzips (Ebene 1 → Ebene 2 → Redaktion → Wissenskarte) */
export function HowItWorks({ compact = false }: { compact?: boolean }) {
  return (
    <div className="mx-auto max-w-4xl">
      <div className="rounded-3xl border border-line bg-surface/60 p-4 sm:p-8">
        <p className="eyebrow mb-3 text-center">Ebene 1 · Themenidentifikation</p>
        <ol className="grid grid-cols-5 gap-1.5 sm:gap-2" aria-label="Zehn Nachrichtenquellen">
          {NEWS_OUTLETS.map((o) => (
            <li key={o.id} className="flex flex-col items-center gap-1 rounded-xl bg-paper px-1 py-2.5 text-center sm:py-3">
              <Newspaper className="h-4 w-4 text-ink-soft" aria-hidden="true" />
              <span className="text-[11px] text-ink-soft sm:text-xs">{o.name}</span>
            </li>
          ))}
        </ol>
        <Arrow />
        <Step n={1} icon={Sparkles} tone="bg-violet-soft text-violet-ink" title="KI-gestützte Themenerkennung" text="Ähnliche Artikel werden gruppiert, Themen nach Medienabdeckung gewichtet. Jede Quelle zählt gleich – und pro Thema nur einmal." />
        <Arrow />
        <p className="eyebrow mb-3 text-center">Ebene 2 · Wissensbasierte Einordnung</p>
        <div className="grid grid-cols-3 gap-2 sm:gap-3">
          {[
            { icon: GraduationCap, name: "OpenAlex", sub: "Forschung", tone: "bg-mint-soft text-mint-ink" },
            { icon: BarChart3, name: "Destatis", sub: "Statistiken", tone: "bg-amber-soft text-amber-ink" },
            { icon: Landmark, name: "Bundestag", sub: "Politik", tone: "bg-violet-soft text-violet-ink" },
          ].map((s) => (
            <div key={s.name} className="card flex flex-col items-center p-3 text-center sm:p-5">
              <span className={`mb-2 flex h-9 w-9 items-center justify-center rounded-xl ${s.tone}`}>
                <s.icon className="h-4.5 w-4.5" aria-hidden="true" />
              </span>
              <span className="text-sm font-semibold sm:text-base">{s.name}</span>
              <span className="text-xs text-muted sm:text-sm">{s.sub}</span>
            </div>
          ))}
        </div>
        <Arrow />
        <Step n={2} icon={Bot} tone="bg-sky-soft text-sky-ink" title="KI-Aufbereitung & Quellenverknüpfung" text="Ein selbst gehostetes Open-Weights-Modell formuliert nur auf Basis gefundener Textstellen (RAG). Aussagen ohne Beleg werden verworfen." />
        <Arrow />
        <Step n={3} icon={ShieldCheck} tone="bg-ev-good-soft text-ev-good" title="Redaktionelle Prüfung" text="Menschen prüfen jede Aussage, jeden Beleg und jede Evidenzbewertung. Nichts wird ohne redaktionelle Freigabe veröffentlicht." />
        <Arrow />
        <div className="prism-wash relative overflow-hidden rounded-2xl border border-line bg-surface p-6 text-center">
          <PrismMark className="mx-auto h-10 w-10" />
          <div className="mt-2 font-serif text-2xl font-semibold tracking-wide">Wissenskarte</div>
          <p className="mt-1 text-sm text-ink-soft">Fakten · Evidenz · Perspektiven · offene Fragen</p>
        </div>
      </div>
      {!compact && (
        <p className="mt-5 text-center text-sm text-muted">
          Die Nachrichtenquellen zeigen, <em>worüber</em> gesprochen wird. Wissenschaftliche und institutionelle Quellen helfen, <em>was wir wissen</em>, einzuordnen.{" "}
          <Link href="/governance" className="font-medium text-ink underline underline-offset-2">Zur Governance-Seite</Link>
        </p>
      )}
    </div>
  );
}
