import {
  AlertTriangle, Bot, CheckCircle2, Compass, EyeOff, GitCompare, GraduationCap, HandCoins, Layers,
  Newspaper, PenLine, Scale, Search, ShieldCheck, UserCheck, Wrench, XCircle,
} from "lucide-react";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { EvidenceLegend } from "@/components/EvidenceLegend";
import { OutletExplorer } from "@/components/governance/OutletExplorer";
import { NEWS_OUTLETS } from "@/config/news-sources";
import { PROVIDERS } from "@/lib/taxonomy";

export const metadata: Metadata = {
  title: "Governance & Transparenz",
  description: "Wie PRISM Quellen auswählt, Themen gewichtet, Evidenz bewertet und KI einsetzt.",
};

const TOC = [
  { id: "quellen", label: "Welche Nachrichtenquellen?", icon: Newspaper },
  { id: "gewichtung", label: "Wie wird gewichtet?", icon: Scale },
  { id: "themenerkennung", label: "Wie werden Themen erkannt?", icon: Search },
  { id: "blinde-flecken", label: "Was wird nicht erfasst?", icon: EyeOff },
  { id: "wissenschaft", label: "Wie werden Fachquellen gewählt?", icon: GraduationCap },
  { id: "evidenz", label: "Wie wird Evidenz bewertet?", icon: Layers },
  { id: "widersprueche", label: "Umgang mit Widersprüchen", icon: GitCompare },
  { id: "ki", label: "Welche Rolle spielt KI?", icon: Bot },
  { id: "menschen", label: "Was entscheiden Menschen?", icon: UserCheck },
  { id: "korrekturen", label: "Wie werden Fehler korrigiert?", icon: Wrench },
  { id: "interessen", label: "Interessen & Abhängigkeiten", icon: HandCoins },
];

function Block({ id, eyebrow, title, children }: { id: string; eyebrow: string; title: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} className="scroll-mt-28 border-t border-line pt-12">
      <p className="eyebrow">{eyebrow}</p>
      <h2 id={`${id}-h`} className="mt-2 font-serif text-3xl font-semibold">{title}</h2>
      <div className="mt-5 space-y-4 text-[17px] leading-relaxed text-ink-soft">{children}</div>
    </section>
  );
}

function Check({ children, no = false }: { children: ReactNode; no?: boolean }) {
  const Icon = no ? XCircle : CheckCircle2;
  return (
    <li className="flex gap-3">
      <Icon className={`mt-1 h-4.5 w-4.5 shrink-0 ${no ? "text-ev-contested" : "text-ev-good"}`} aria-hidden="true" />
      <span>{children}</span>
    </li>
  );
}

export default function GovernancePage() {
  return (
    <>
      <section className="relative overflow-hidden bg-ink text-white">
        <div className="prism-gradient absolute inset-x-0 top-0 h-1" aria-hidden="true" />
        <div className="absolute inset-0 opacity-[0.08] prism-wash" aria-hidden="true" />
        <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 md:py-24">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-white/60">Governance &amp; Transparenz</p>
          <h1 className="mt-4 max-w-4xl font-serif text-4xl font-medium leading-[1.08] tracking-tight sm:text-6xl">
            Nicht absolute Neutralität.<br className="hidden sm:block" /> Sondern größtmögliche Nachvollziehbarkeit.
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-white/75">
            Transparenz ist bei PRISM keine Nebenfunktion, sondern Teil des Produkts. Auf dieser Seite legen wir offen,
            wie Themen ausgewählt, gewichtet, eingeordnet und geprüft werden – und wo die Grenzen unseres Ansatzes liegen.
          </p>
          <div className="mt-10 flex max-w-3xl gap-4 rounded-2xl border border-white/15 bg-white/5 p-5">
            <Compass className="mt-0.5 h-6 w-6 shrink-0 text-white/80" aria-hidden="true" />
            <p className="text-white/85">
              <strong className="font-semibold text-white">Auch PRISM nimmt Einfluss.</strong> Welche Quellen wir beobachten, welche Themen wir aufgreifen
              und wie wir sie gewichten, prägt die Wahrnehmung gesellschaftlicher Ereignisse. Diesen Einfluss können wir nicht vermeiden –
              aber wir können ihn sichtbar und überprüfbar machen.
            </p>
          </div>
        </div>
      </section>

      <div className="mx-auto grid max-w-7xl gap-12 px-4 py-12 sm:px-6 lg:grid-cols-[250px_minmax(0,1fr)]">
        <aside className="hidden lg:block">
          <nav aria-label="Inhalt der Governance-Seite" className="sticky top-28">
            <p className="eyebrow mb-3">Inhalt</p>
            <ol className="space-y-0.5">
              {TOC.map((t) => (
                <li key={t.id}>
                  <a href={`#${t.id}`} className="flex items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm text-ink-soft hover:bg-line-soft hover:text-ink">
                    <t.icon className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" /> {t.label}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        </aside>

        <div className="min-w-0 space-y-14">
          {/* Mobile-TOC */}
          <nav aria-label="Inhalt" className="grid grid-cols-2 gap-2 lg:hidden">
            {TOC.map((t) => (
              <a key={t.id} href={`#${t.id}`} className="card flex items-center gap-2 p-3 text-sm">
                <t.icon className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" /> {t.label}
              </a>
            ))}
          </nav>

          <Block id="quellen" eyebrow="Ebene 1 · Themenidentifikation" title="Welche Nachrichtenquellen berücksichtigt werden">
            <p>
              PRISM beobachtet {NEWS_OUTLETS.length} deutsche Nachrichtenquellen. Sie dienen ausschließlich dazu zu erkennen,
              <strong className="text-ink"> worüber gesellschaftlich gesprochen wird</strong>. Inhaltliche Aussagen in den Wissenskarten stützen sich
              nicht auf diese Medien, sondern auf wissenschaftliche und institutionelle Quellen (Ebene 2).
            </p>
            <p>
              Die Auswahl soll die Vielfalt der deutschen Medienlandschaft abbilden: öffentlich-rechtlich und privat, überregional und regional,
              unterschiedliche politische Ausrichtungen, Print, Rundfunk und digitale Angebote, Qualitäts- und Boulevardpresse.
            </p>
            <div className="!mt-8 !text-base">
              <OutletExplorer />
            </div>
          </Block>

          <Block id="gewichtung" eyebrow="Gewichtung" title="Welche Gewichtung jede Quelle erhält">
            <div className="grid gap-3 sm:grid-cols-2">
              {[
                ["Gleiches Gewicht", "Jede der zehn Quellen hat im Prototyp das Gewicht 1,0. Kein Medium zählt mehr als ein anderes."],
                ["Einmal pro Thema", "Ein Medium wird pro Thema höchstens einmal gezählt – egal, ob es einen oder zehn Artikel veröffentlicht."],
                ["Einfache Formel", "8 von 10 berichtenden Quellen ergeben eine Medienabdeckung von 80 Prozent."],
                ["Abhängigkeiten sichtbar", "Beruhen Berichte auf derselben Agenturmeldung, wird das markiert (schraffierte Segmente)."],
              ].map(([t, d]) => (
                <div key={t} className="card p-5">
                  <h3 className="font-semibold text-ink">{t}</h3>
                  <p className="mt-1 text-[15px]">{d}</p>
                </div>
              ))}
            </div>
            <div className="card flex flex-col items-center gap-2 p-6 text-center font-serif text-xl text-ink sm:text-2xl">
              <span>Medienabdeckung = <span className="text-violet-ink">berichtende Quellen</span> ÷ <span className="text-mint-ink">alle Quellen</span></span>
              <span className="font-sans text-sm text-muted">Beispiel: 8 ÷ 10 = 80 %</span>
            </div>
            <div className="flex gap-3 rounded-xl border border-ev-contested/20 bg-ev-contested-soft p-5 text-[15px]">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-ev-contested" aria-hidden="true" />
              <p className="text-ink">
                <strong>Die Medienabdeckung ist ausdrücklich kein Indikator für Wahrheit oder wissenschaftliche Evidenz.</strong>{" "}
                Sie zeigt nur, wie breit ein Thema aufgegriffen wird. Ein Thema, über das alle berichten, kann schlecht belegt sein – und umgekehrt.
              </p>
            </div>
          </Block>

          <Block id="themenerkennung" eyebrow="Prozess" title="Wie Themen erkannt und priorisiert werden">
            <ol className="grid gap-3 sm:grid-cols-2">
              {[
                ["Abrufen", "Nachrichtenquellen werden regelmäßig über öffentliche Feeds abgerufen."],
                ["Ähnlichkeit erkennen", "Inhaltlich ähnliche Artikel werden über semantische Vektoren erkannt."],
                ["Zusammenfassen", "Artikel werden zu übergeordneten Themen gebündelt – nicht einzelne Meldungen stehen im Vordergrund."],
                ["Quellen zählen", "Ermittelt wird, wie viele unterschiedliche Quellen ein Thema aufgreifen."],
                ["Gewichten", "Themen werden nach Medienabdeckung sortiert. Ab 5 von 10 Quellen wird ein Thema der Redaktion vorgeschlagen."],
                ["Recherchieren", "Passende wissenschaftliche und institutionelle Quellen werden gesucht."],
                ["Entwerfen", "Ein KI-Modell erstellt einen Entwurf – ausschließlich auf Basis gefundener Textstellen."],
                ["Prüfen & veröffentlichen", "Die Redaktion prüft jede Aussage und gibt die Karte frei."],
              ].map(([t, d], i) => (
                <li key={t} className="card flex gap-4 p-4">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-paper font-mono text-sm text-ink">{i + 1}</span>
                  <div>
                    <h3 className="font-semibold text-ink">{t}</h3>
                    <p className="text-[15px]">{d}</p>
                  </div>
                </li>
              ))}
            </ol>
          </Block>

          <Block id="blinde-flecken" eyebrow="Grenzen" title="Welche Themen möglicherweise nicht erfasst werden">
            <p>Jedes Auswahlverfahren hat blinde Flecken. Bei PRISM sind uns insbesondere diese bewusst:</p>
            <ul className="space-y-3">
              <Check no>Themen, über die wenige große Medien berichten – etwa lokale Ereignisse, Nischenthemen oder Anliegen marginalisierter Gruppen.</Check>
              <Check no>Langsame, strukturelle Entwicklungen ohne aktuellen Nachrichtenanlass, z. B. schleichender Biodiversitätsverlust.</Check>
              <Check no>Internationale Themen, die in deutschen Medien wenig Beachtung finden.</Check>
              <Check no>Perspektiven, die in der Auswahl der zehn Quellen unterrepräsentiert sind, etwa migrantische Medien oder Fachpresse.</Check>
            </ul>
            <p>
              Geplant ist deshalb ein offener Themenvorschlag durch die Community sowie eine regelmäßige, öffentliche Überprüfung der Quellenauswahl.
            </p>
          </Block>

          <Block id="wissenschaft" eyebrow="Ebene 2 · Wissensbasierte Einordnung" title="Wie wissenschaftliche und institutionelle Quellen ausgewählt werden">
            <div className="grid gap-3 sm:grid-cols-2">
              {(Object.keys(PROVIDERS) as (keyof typeof PROVIDERS)[]).map((k) => (
                <a key={k} href={PROVIDERS[k].url} target="_blank" rel="noopener noreferrer" className="card group p-5 hover:border-ink/20">
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${PROVIDERS[k].classes}`}>{PROVIDERS[k].label}</span>
                  <p className="mt-2 text-[15px] text-ink-soft group-hover:text-ink">{PROVIDERS[k].description}</p>
                </a>
              ))}
            </div>
            <p>Bei der Auswahl gelten folgende Kriterien:</p>
            <ul className="space-y-3">
              <Check>Primärquellen vor Sekundärquellen: Gesetzestext statt Pressemitteilung, Studie statt Bericht über die Studie.</Check>
              <Check>Übersichtsarbeiten und Metaanalysen vor Einzelstudien, wenn vorhanden.</Check>
              <Check>Begutachtete Publikationen und amtliche Statistiken mit dokumentierter Methodik.</Check>
              <Check>Offen zugängliche Quellen werden bevorzugt, damit alle die Belege selbst prüfen können.</Check>
              <Check>Jede Aussage verweist auf eine <strong className="text-ink">konkrete Textstelle</strong>, nicht nur auf ein ganzes Dokument.</Check>
            </ul>
          </Block>

          <Block id="evidenz" eyebrow="Evidenz" title="Wie Evidenz bewertet wird">
            <p>
              Jede zentrale Aussage erhält einen von fünf Evidenzstatus. Die Bewertung berücksichtigt Studiendesign, Anzahl und Unabhängigkeit der Quellen,
              Aktualität und die Frage, ob es sich um eine Tatsache, eine Prognose oder eine Bewertung handelt. Die Begründung ist bei jeder Quelle einsehbar.
            </p>
            <div className="!text-base"><EvidenceLegend columns={3} /></div>
          </Block>

          <Block id="widersprueche" eyebrow="Ausgewogenheit" title="Wie widersprüchliche Informationen behandelt werden">
            <p>
              Widersprechen sich seriöse Quellen, zeigen wir das offen und kennzeichnen die Aussage als <em>umstritten</em>.
              Wir lösen Widersprüche nicht künstlich auf.
            </p>
            <p>
              Gleichzeitig vermeiden wir <strong className="text-ink">falsche Ausgewogenheit</strong> („False Balance“): Positionen, die wissenschaftlich
              deutlich schwächer gestützt sind, werden nicht so dargestellt, als stünden sie gleichrangig neben gut belegten Erkenntnissen. Solche Fälle erhalten
              einen sichtbaren Gewichtungshinweis.
            </p>
          </Block>

          <Block id="ki" eyebrow="Künstliche Intelligenz" title="Welche Rolle künstliche Intelligenz spielt">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="card p-5">
                <h3 className="font-semibold text-ink">KI hilft bei …</h3>
                <ul className="mt-3 space-y-2.5 text-[15px]">
                  <Check>Gruppieren ähnlicher Artikel zu Themen</Check>
                  <Check>Vorschlagen passender Fachquellen</Check>
                  <Check>Finden relevanter Textstellen (RAG)</Check>
                  <Check>Formulieren eines ersten Entwurfs</Check>
                  <Check>Vorschlagen eines Evidenzstatus</Check>
                </ul>
              </div>
              <div className="card p-5">
                <h3 className="font-semibold text-ink">KI entscheidet nicht über …</h3>
                <ul className="mt-3 space-y-2.5 text-[15px]">
                  <Check no>die Veröffentlichung einer Wissenskarte</Check>
                  <Check no>die endgültige Evidenzbewertung</Check>
                  <Check no>die Auswahl der Nachrichtenquellen</Check>
                  <Check no>Aussagen ohne gefundenen Beleg – diese werden verworfen</Check>
                </ul>
              </div>
            </div>
            <p>
              Eingesetzt werden ausschließlich <strong className="text-ink">offene, selbst gehostete Modelle (Open Weights)</strong> in einer RAG-Architektur:
              Das Modell formuliert nur auf Basis gefundener Quellenstellen. Es entwickelt kein eigenes Weltwissen in die Texte ein. Welches Modell in welcher Version
              einen Entwurf erstellt hat, wird dokumentiert.
            </p>
          </Block>

          <Block id="menschen" eyebrow="Redaktion" title="Welche Entscheidungen Menschen treffen">
            <ul className="space-y-3">
              <Check>Ob ein vorgeschlagenes Thema überhaupt bearbeitet wird</Check>
              <Check>Ob jede einzelne Aussage durch die verlinkte Textstelle gedeckt ist</Check>
              <Check>Welcher Evidenzstatus vergeben wird</Check>
              <Check>Welche Perspektiven dargestellt und wie sie gewichtet werden</Check>
              <Check>Die Freigabe zur Veröffentlichung – nach dem Vier-Augen-Prinzip</Check>
            </ul>
            <div className="card flex gap-4 p-5">
              <ShieldCheck className="h-6 w-6 shrink-0 text-ev-good" aria-hidden="true" />
              <p className="text-ink">Keine KI-generierten Inhalte werden ohne redaktionelle Freigabe veröffentlicht.</p>
            </div>
          </Block>

          <Block id="korrekturen" eyebrow="Fehlerkultur" title="Wie Fehler korrigiert werden">
            <ol className="grid gap-3 sm:grid-cols-3">
              {[
                ["Melden", "Unter jeder Wissenskarte können Fehler und fehlende Perspektiven gemeldet werden."],
                ["Prüfen", "Die Redaktion prüft jeden Hinweis und dokumentiert das Ergebnis."],
                ["Dokumentieren", "Jede Änderung erscheint mit Datum, Art und Begründung in der Änderungshistorie."],
              ].map(([t, d], i) => (
                <li key={t} className="card p-5">
                  <span className="font-mono text-xs text-muted">0{i + 1}</span>
                  <h3 className="mt-1 flex items-center gap-2 font-semibold text-ink"><PenLine className="h-4 w-4" aria-hidden="true" />{t}</h3>
                  <p className="mt-1 text-[15px]">{d}</p>
                </li>
              ))}
            </ol>
            <p>Korrekturen werden nie stillschweigend vorgenommen. Frühere Versionen bleiben einsehbar.</p>
          </Block>

          <Block id="interessen" eyebrow="Offenlegung" title="Welche Interessen und Abhängigkeiten bestehen können">
            <ul className="space-y-3">
              <Check>Finanzierung: Die Entwicklung soll über öffentliche Förderung und Stiftungen finanziert werden. Förderer haben keinen Einfluss auf Inhalte; alle Förderungen werden hier veröffentlicht.</Check>
              <Check>Quellenauswahl: Die Auswahl der zehn Medien ist eine redaktionelle Entscheidung mit Wirkung auf die Themenagenda.</Check>
              <Check>Technik: Sprachmodelle können Verzerrungen aus ihren Trainingsdaten enthalten. Deshalb formulieren sie nur auf Basis belegter Textstellen und werden menschlich geprüft.</Check>
              <Check>Team: Auch die Redaktion hat Prägungen und blinde Flecken. Ein externer Beirat aus Wissenschaft, Journalismus und Zivilgesellschaft ist geplant.</Check>
              <Check>Offenheit: Code (AGPL-3.0) und Inhalte (CC BY-SA 4.0) sind frei – jede Organisation kann PRISM prüfen, anpassen und selbst betreiben.</Check>
            </ul>
          </Block>
        </div>
      </div>
    </>
  );
}
