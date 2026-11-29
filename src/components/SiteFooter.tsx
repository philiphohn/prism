import Link from "next/link";
import { PrismLogo } from "./PrismLogo";

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-line bg-surface">
      <div className="prism-gradient h-1 opacity-60" aria-hidden="true" />
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-4">
        <div className="md:col-span-2">
          <PrismLogo />
          <p className="mt-3 font-serif text-lg text-ink-soft">Verstehen, was die Welt bewegt.</p>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-muted">
            PRISM ist eine quelloffene Plattform für verständliche, transparente und überprüfbare Wissensvermittlung.
            Ohne Werbung, ohne Tracking, ohne endloses Scrollen.
          </p>
        </div>
        <div>
          <h2 className="eyebrow mb-3">Plattform</h2>
          <ul className="space-y-2 text-sm text-ink-soft">
            <li><Link className="hover:text-ink" href="/">Überblick</Link></li>
            <li><Link className="hover:text-ink" href="/governance">Governance &amp; Transparenz</Link></li>
            <li><Link className="hover:text-ink" href="/governance#evidenz">Wie wir Evidenz bewerten</Link></li>
            <li><Link className="hover:text-ink" href="/redaktion">Redaktionsbereich (Demo)</Link></li>
          </ul>
        </div>
        <div>
          <h2 className="eyebrow mb-3">Offen</h2>
          <ul className="space-y-2 text-sm text-ink-soft">
            <li><Link className="hover:text-ink" href="/ueber">Über PRISM</Link></li>
            <li><Link className="hover:text-ink" href="/ueber#technik">Technik &amp; Open Source</Link></li>
            <li><Link className="hover:text-ink" href="/governance#korrekturen">Fehler melden</Link></li>
            <li><span className="text-muted">Code: AGPL-3.0 · Inhalte: CC BY-SA 4.0</span></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-line-soft">
        <p className="mx-auto max-w-7xl px-4 py-5 text-xs text-muted sm:px-6">
          Prototyp · Alle Inhalte sind Demo-Daten und dienen ausschließlich der Veranschaulichung.
        </p>
      </div>
    </footer>
  );
}
