import { FlaskConical } from "lucide-react";
import Link from "next/link";

export function DemoBanner() {
  return (
    <div className="prism-gradient text-ink">
      <div className="bg-white/70">
        <p className="mx-auto flex max-w-7xl items-center justify-center gap-2 px-4 py-1.5 text-center text-xs text-ink-soft sm:text-[13px]">
          <FlaskConical className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>
            <strong className="font-semibold">Prototyp mit Demo-Daten.</strong> Inhalte, Zahlen und Quellenangaben sind Beispiele und keine realen Recherchen.{" "}
            <Link href="/ueber#prototyp" className="underline underline-offset-2 hover:text-ink">Mehr erfahren</Link>
          </span>
        </p>
      </div>
    </div>
  );
}
