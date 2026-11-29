import { Clock, Code2, Database, FlaskConical, GitBranch, HeartHandshake, Layers, Lock, Server, ShieldCheck, Sparkles, Users } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { HowItWorks } from "@/components/HowItWorks";
import { PrismMark } from "@/components/PrismLogo";

export const metadata: Metadata = {
  title: "Über PRISM",
  description: "Vision, Funktionsweise und Technik der Open-Source-Plattform PRISM.",
};

const QUESTIONS = [
  ["Was passiert gerade?", "Sachliche Darstellung des aktuellen Geschehens – ohne Zuspitzung."],
  ["Warum ist das relevant?", "Einordnung der gesellschaftlichen Bedeutung und möglicher Auswirkungen."],
  ["Was wissen wir tatsächlich?", "Belegte Fakten aus amtlicher Statistik und Originaldokumenten."],
  ["Welche Perspektiven gibt es?", "Unterschiedliche Sichtweisen – fair, aber nicht künstlich gleich gewichtet."],
  ["Was ist wissenschaftlich belegt?", "Forschungsstand mit klar gekennzeichneter Evidenz."],
  ["Was bleibt unklar?", "Offene Fragen, Unsicherheiten und Grenzen des Wissens."],
];

export default function AboutPage() {
  return (
    <>
      <section className="prism-wash border-b border-line">
        <div className="mx-auto max-w-5xl px-4 py-16 text-center sm:px-6 md:py-24">
          <PrismMark className="mx-auto h-14 w-14" />
          <h1 className="mt-6 font-serif text-4xl font-medium leading-tight tracking-tight sm:text-6xl">
            Ein Prisma zerlegt Licht in seine Farben.
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-ink-soft md:text-xl">
            PRISM zerlegt komplexe Themen in ihre Bestandteile: Fakten, Evidenz, Perspektiven und offene Fragen.
            Damit Menschen auch mit wenig Zeit verstehen können, was die Welt bewegt – und sich selbst ein Urteil bilden.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-6xl space-y-24 px-4 py-16 sm:px-6">
        <section aria-labelledby="fragen">
          <p className="eyebrow">Produktvision</p>
          <h2 id="fragen" className="mt-2 max-w-2xl font-serif text-3xl font-semibold">Sechs Fragen, in wenigen Minuten beantwortet</h2>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {QUESTIONS.map(([q, a], i) => {
              const tones = ["bg-rose-soft", "bg-amber-soft", "bg-mint-soft", "bg-sky-soft", "bg-violet-soft", "bg-line-soft"];
              return (
                <div key={q} className={`rounded-2xl p-6 ${tones[i]}`}>
                  <span className="font-mono text-xs text-muted">0{i + 1}</span>
                  <h3 className="mt-2 font-serif text-xl font-semibold">{q}</h3>
                  <p className="mt-2 text-[15px] text-ink-soft">{a}</p>
                </div>
              );
            })}
          </div>
        </section>

        <section aria-labelledby="fuer-wen" className="grid gap-10 md:grid-cols-2 md:items-center">
          <div>
            <p className="eyebrow">Für wen?</p>
            <h2 id="fuer-wen" className="mt-2 font-serif text-3xl font-semibold">Für Menschen mit vollem Alltag</h2>
            <p className="mt-4 text-[17px] leading-relaxed text-ink-soft">
              Eltern, Alleinerziehende, Berufstätige und alle, die sich fundiert informieren wollen, denen dafür aber oft die Zeit fehlt.
              PRISM soll Orientierung bieten, ohne zu überfordern – und ohne zu bevormunden.
            </p>
            <p className="mt-4 text-[17px] leading-relaxed text-ink-soft">
              Zugleich ist PRISM eine offene Infrastruktur für Redaktionen, Bildungseinrichtungen und zivilgesellschaftliche Organisationen,
              die die Plattform selbst betreiben und anpassen können.
            </p>
          </div>
          <ul className="grid gap-3 sm:grid-cols-2">
            {[
              { icon: Clock, t: "Wenige Minuten", d: "Jede Karte beginnt mit „Auf einen Blick“." },
              { icon: ShieldCheck, t: "Überprüfbar", d: "Jede Aussage mit konkreter Textstelle." },
              { icon: Lock, t: "Ohne Werbung & Tracking", d: "Keine Personalisierung, keine Filterblase." },
              { icon: Users, t: "Barrierearm", d: "Ziel: WCAG 2.1 AA, klare Sprache." },
            ].map((x) => (
              <li key={x.t} className="card p-5">
                <x.icon className="h-5 w-5 text-ink-soft" aria-hidden="true" />
                <h3 className="mt-3 font-semibold">{x.t}</h3>
                <p className="mt-1 text-sm text-ink-soft">{x.d}</p>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="ebenen">
          <div className="mx-auto mb-10 max-w-2xl text-center">
            <p className="eyebrow">Zwei Quellenebenen</p>
            <h2 id="ebenen" className="mt-2 font-serif text-3xl font-semibold">Worüber gesprochen wird – und was wir wissen</h2>
            <p className="mt-3 text-ink-soft">
              Nachrichtenquellen identifizieren die Themen. Wissenschaftliche und institutionelle Quellen helfen, sie einzuordnen und Aussagen zu überprüfen.
            </p>
          </div>
          <HowItWorks compact />
        </section>

        <section id="technik" aria-labelledby="technik-h" className="scroll-mt-28">
          <p className="eyebrow">Technik &amp; Open Source</p>
          <h2 id="technik-h" className="mt-2 font-serif text-3xl font-semibold">Offene Architektur</h2>
          <p className="mt-3 max-w-2xl text-ink-soft">
            Kern ist ein offenes Datenmodell auf Aussagenebene: Jede Aussage einer Wissenskarte verweist auf eine konkrete Textstelle, trägt einen Evidenzstatus und ist versioniert.
          </p>
          <div className="mt-8 grid gap-4 md:grid-cols-4">
            {[
              { icon: Code2, t: "Frontend", d: "Next.js, TypeScript, Tailwind CSS – barrierearm, responsiv. (dieser Prototyp)" },
              { icon: Server, t: "Backend", d: "Python & FastAPI als offene REST-API – auch für spätere Apps." },
              { icon: Database, t: "Daten", d: "PostgreSQL mit pgvector für Daten und semantische Suche." },
              { icon: Sparkles, t: "KI", d: "Selbst gehostete Open-Weights-Modelle in einer RAG-Architektur." },
            ].map((x) => (
              <div key={x.t} className="card p-5">
                <x.icon className="h-5 w-5 text-ink-soft" aria-hidden="true" />
                <h3 className="mt-3 font-semibold">{x.t}</h3>
                <p className="mt-1 text-sm text-ink-soft">{x.d}</p>
              </div>
            ))}
          </div>
          <div className="mt-4 grid gap-4 md:grid-cols-3">
            {[
              { icon: Layers, t: "Offene Schnittstellen", d: "Bundestag-DIP, Destatis (GENESIS), OpenAlex und Dokumentenimport." },
              { icon: GitBranch, t: "Lizenzen", d: "Code unter AGPL-3.0, Inhalte unter CC BY-SA 4.0." },
              { icon: HeartHandshake, t: "Selbst betreibbar", d: "Organisationen können PRISM hosten, anpassen und weiterentwickeln." },
            ].map((x) => (
              <div key={x.t} className="card p-5">
                <x.icon className="h-5 w-5 text-ink-soft" aria-hidden="true" />
                <h3 className="mt-3 font-semibold">{x.t}</h3>
                <p className="mt-1 text-sm text-ink-soft">{x.d}</p>
              </div>
            ))}
          </div>
        </section>

        <section id="prototyp" aria-labelledby="prototyp-h" className="scroll-mt-28">
          <div className="rounded-3xl border border-ev-limited/25 bg-ev-limited-soft/60 p-6 sm:p-10">
            <div className="flex items-center gap-2 text-ev-limited">
              <FlaskConical className="h-5 w-5" aria-hidden="true" />
              <p className="text-xs font-semibold uppercase tracking-[0.14em]">Über diesen Prototyp</p>
            </div>
            <h2 id="prototyp-h" className="mt-3 font-serif text-3xl font-semibold">Alle Inhalte sind Demo-Daten</h2>
            <div className="mt-4 grid gap-6 text-[15px] leading-relaxed text-ink-soft md:grid-cols-2">
              <ul className="space-y-2">
                <li>• Themen, Ereignisse und Zahlen sind <strong className="text-ink">realistisch wirkende Beispiele</strong>, keine aktuellen Recherchen.</li>
                <li>• Wissenschaftliche Quellen sind als <strong className="text-ink">Platzhalter</strong> gekennzeichnet. Es werden keine Studien oder Zitate erfunden.</li>
                <li>• Textstellen sind als „Beispielhafte Textstelle (Demo)“ markiert und keine Originalzitate.</li>
              </ul>
              <ul className="space-y-2">
                <li>• Links führen zur Suche bzw. Startseite der echten Dienste (OpenAlex, Destatis, Bundestag-DIP) oder zu existierenden Gesetzestexten.</li>
                <li>• Die zehn Nachrichtenquellen sind neutrale Platzhalter; die endgültige Auswahl ist konfigurierbar.</li>
                <li>• Es sind keine echten API-Anbindungen oder KI-Modelle aktiv.</li>
              </ul>
            </div>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/" className="rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-white">Themen ansehen</Link>
              <Link href="/redaktion" className="rounded-full border border-ink/15 bg-surface px-5 py-2.5 text-sm font-medium">Redaktionsbereich ausprobieren</Link>
            </div>
          </div>
        </section>

        <section aria-labelledby="fahrplan">
          <p className="eyebrow">Fahrplan</p>
          <h2 id="fahrplan" className="mt-2 font-serif text-3xl font-semibold">Vom Prototyp zur offenen Plattform</h2>
          <ol className="mt-8 grid gap-4 md:grid-cols-5">
            {[
              ["Monat 1", "Datenmodell für Wissenskarten, Quellen und Evidenzstufen; Nutzer- und Expert:inneninterviews."],
              ["Monat 2–3", "Alpha-Prototyp, Anbindung erster öffentlicher Quellen, rund 30 Beispielkarten."],
              ["Monat 4", "KI-gestützte Analyse und Strukturierung; erste öffentliche Tests."],
              ["Monat 5", "Verständlichkeits- und Nutzungstests mit der Zielgruppe."],
              ["Monat 6", "Dokumentierter Open-Source-Prototyp, Community und Pilotpartner."],
            ].map(([m, d], i) => (
              <li key={m} className="card relative overflow-hidden p-5">
                <div className="prism-gradient absolute inset-x-0 top-0 h-1" style={{ opacity: 0.3 + i * 0.15 }} aria-hidden="true" />
                <span className="text-sm font-semibold">{m}</span>
                <p className="mt-2 text-sm text-ink-soft">{d}</p>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </>
  );
}
