import Link from "next/link";
import { CATEGORIES } from "@/lib/taxonomy";
import type { CategoryId } from "@/lib/types";
import { cn } from "@/lib/format";

export function CategoryNav({ active, counts }: { active?: CategoryId; counts: Record<string, number> }) {
  return (
    <nav aria-label="Kategorien" className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
      <ul className="flex gap-2 pb-1">
        <li>
          <Link href="/" aria-current={!active ? "page" : undefined}
            className={cn("inline-flex items-center gap-2 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-sm", !active ? "border-ink bg-ink text-white" : "border-line bg-surface text-ink-soft hover:border-ink/30")}>
            Alle Themen <span className={cn("text-xs", !active ? "text-white/70" : "text-muted")}>{Object.values(counts).reduce((a, b) => a + b, 0)}</span>
          </Link>
        </li>
        {CATEGORIES.map((c) => {
          const on = active === c.id;
          return (
            <li key={c.id}>
              <Link href={`/kategorie/${c.id}`} aria-current={on ? "page" : undefined}
                className={cn("inline-flex items-center gap-2 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-sm",
                  on ? cn(c.tone.soft, c.tone.ring, c.tone.ink, "font-medium") : "border-line bg-surface text-ink-soft hover:border-ink/30")}>
                <span className={cn("h-2 w-2 rounded-full", c.tone.dot)} aria-hidden="true" />
                {c.label}
                <span className="text-xs text-muted">{counts[c.id] ?? 0}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
