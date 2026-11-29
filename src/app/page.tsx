import { ArrowRight, CheckCircle2, Eye, Scale, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { CategoryNav } from "@/components/CategoryNav";
import { EvidenceLegend } from "@/components/EvidenceLegend";
import { HowItWorks } from "@/components/HowItWorks";
import { KnowledgeCard } from "@/components/KnowledgeCard";
import { NEWS_OUTLETS } from "@/config/news-sources";
import { getTopics } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { DEMO_NOW } from "@/lib/format";

const QUESTIONS = [
  "Was passiert gerade?",
  "Warum ist das relevant?",
  "Was wissen wir tatsächlich?",
  "Welche Perspektiven gibt es?",
  "Was ist belegt?",
  "Was bleibt unklar?",
];

export default async function HomePage() {
  const topics = await getTopics();
  const counts = topics.reduce<Record<string, number>>((acc, t) => ({ ...acc, [t.category]: (acc[t.category] ?? 0) + 1 }), {});
  const totalSources = topics.reduce((s, t) => s + t.sources.length, 0);
  const weekday = new Intl.DateTimeFormat("de-DE", { weekday: "long", timeZone: "Europe/Berlin" }).format(DEMO_NOW);

  return (
    <>
      {/* Hero */}
      <section className="prism-wash border-b border-line">
        <div className="mx-auto max-w-7xl px-4 pb-14 pt-14 sm:px-6 md:pb-20 md:pt-20">
          <p className="eyebrow">{weekday}, {formatDate(DEMO_NOW.toISOString())} · Ihr Überblick</p>
          <h1 className="mt-4 max-w-4xl font-serif text-[2.6rem] font-medium leading-[1.05] tracking-tight text-ink sm:text-6xl md:text-7xl">
            Verstehen, was die Welt&nbsp;bewegt.
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-ink-soft md:text-xl">
            Die wichtigsten Themen des Tages – eingeordnet mit Forschung, amtlicher Statistik und Originalquellen.
            Jede Aussage ist belegt. In wenigen Minuten.
          </p>
          <ul className="mt-8 flex flex-wrap gap-2" aria-label="Fragen, die jede Wissenskarte beantwortet">
            {QUESTIONS.map((q) => (
              <li key={q} className="rounded-full border border-line bg-surface/80 px-3.5 py-1.5 text-sm text-ink-soft">
                {q}
              </li>
            ))}
          </ul>
          <dl className="mt-10 grid max-w-3xl grid-cols-2 gap-6 border-t border-line pt-6 sm:grid-cols-4">
            {[
              [String(topics.length), "Themen heute"],
              [String(NEWS_OUTLETS.length), "Nachrichtenquellen"],
              [String(totalSources), "verlinkte Belege"],
              ["100 %", "redaktionell geprüft"],
            ].map(([v, l]) => (
              <div key={l}>
                <dt className="sr-only">{l}</dt>
                <dd className="font-serif text-3xl font-semibold text-ink">{v}</dd>
                <dd className="text-sm text-muted">{l}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* Themen */}
      <section className="mx-auto max-w-7xl px-4 pt-14 sm:px-6" aria-labelledby="themen">
        <div className="mb-6 flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
          <div>
            <h2 id="themen" className="font-serif text-3xl font-semibold text-ink">Die Themen des Tages</h2>
            <p className="mt-1 text-ink-soft">Sortiert nach Medienabdeckung – also danach, wie viele der zehn Quellen berichten. Nicht nach Wichtigkeit oder Wahrheit.</p>
          </div>
          <Link href="/governance#gewichtung" className="inline-flex items-center gap-1 text-sm font-medium text-ink-soft hover:text-ink">
            Wie gewichtet wird <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
        <CategoryNav counts={counts} />
        <div className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {topics.map((t, i) => (
            <KnowledgeCard key={t.slug} topic={t} featured={i === 0} />
          ))}
        </div>

        <div className="mt-10 flex flex-col items-center gap-2 rounded-2xl border border-dashed border-line px-6 py-8 text-center">
          <CheckCircle2 className="h-6 w-6 text-ev-good" aria-hidden="true" />
          <p className="font-serif text-xl font-semibold">Das war&apos;s für heute.</p>
          <p className="max-w-lg text-sm text-ink-soft">
            Sie haben alle {topics.length} Themen gesehen. PRISM verzichtet bewusst auf endloses Scrollen – Sie sind auf dem aktuellen Stand.
          </p>
        </div>
      </section>

      {/* Evidenz */}
      <section className="mx-auto max-w-7xl px-4 pt-24 sm:px-6" aria-labelledby="evidenz">
        <div className="mb-8 max-w-2xl">
          <p className="eyebrow">Beleglage</p>
          <h2 id="evidenz" className="mt-2 font-serif text-3xl font-semibold">So lesen Sie die Kennzeichnungen</h2>
          <p className="mt-2 text-ink-soft">Jede zentrale Aussage trägt einen Evidenzstatus. So erkennen Sie auf einen Blick, was gesichert ist – und was nicht.</p>
        </div>
        <EvidenceLegend />
      </section>

      {/* Funktionsprinzip */}
      <section className="mx-auto max-w-7xl px-4 pt-24 sm:px-6" aria-labelledby="prinzip">
        <div className="mx-auto mb-10 max-w-2xl text-center">
          <p className="eyebrow">Funktionsprinzip</p>
          <h2 id="prinzip" className="mt-2 font-serif text-3xl font-semibold">Wie eine Wissenskarte entsteht</h2>
          <p className="mt-2 text-ink-soft">Zwei Quellenebenen, KI als Werkzeug, Menschen als letzte Instanz.</p>
        </div>
        <HowItWorks />
      </section>

      {/* Governance-Teaser */}
      <section className="mx-auto max-w-7xl px-4 pt-24 sm:px-6">
        <div className="relative overflow-hidden rounded-3xl bg-ink px-6 py-12 text-white sm:px-12">
          <div className="prism-gradient absolute inset-x-0 top-0 h-1" aria-hidden="true" />
          <div className="grid gap-10 md:grid-cols-[1.2fr_1fr] md:items-center">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-white/60">Governance &amp; Transparenz</p>
              <h2 className="mt-3 font-serif text-3xl font-medium leading-tight sm:text-4xl">
                Nicht absolute Neutralität.<br />Sondern größtmögliche Nachvollziehbarkeit.
              </h2>
              <p className="mt-4 max-w-xl text-white/75">
                Auch PRISM beeinflusst durch Themen- und Quellenauswahl, wie Ereignisse wahrgenommen werden. Deshalb legen wir offen,
                welche Quellen wir nutzen, wie wir gewichten, was KI tut – und was Menschen entscheiden.
              </p>
              <Link href="/governance" className="mt-6 inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-medium text-ink hover:bg-white/90">
                Zur Governance-Seite <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
            <ul className="space-y-3">
              {[
                { icon: Scale, t: "Gleiche Gewichtung", d: "Jede der zehn Quellen zählt gleich – und pro Thema nur einmal." },
                { icon: Eye, t: "Offengelegte Abhängigkeiten", d: "Übernommene Agenturmeldungen werden sichtbar markiert." },
                { icon: ShieldCheck, t: "Menschliche Freigabe", d: "Keine KI-generierten Inhalte ohne redaktionelle Prüfung." },
              ].map((x) => (
                <li key={x.t} className="flex gap-4 rounded-2xl bg-white/5 p-4">
                  <x.icon className="mt-0.5 h-5 w-5 shrink-0 text-white/70" aria-hidden="true" />
                  <div>
                    <div className="font-medium">{x.t}</div>
                    <div className="text-sm text-white/65">{x.d}</div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </>
  );
}
