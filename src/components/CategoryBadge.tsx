import Link from "next/link";
import { categoryById } from "@/lib/taxonomy";
import type { CategoryId } from "@/lib/types";
import { cn } from "@/lib/format";

export function CategoryBadge({ id, link = false, className }: { id: CategoryId; link?: boolean; className?: string }) {
  const c = categoryById(id);
  const cls = cn(
    "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium",
    c.tone.soft, c.tone.ink, c.tone.ring, link && "hover:brightness-[0.97] relative z-10", className,
  );
  const inner = (
    <>
      <span className={cn("h-1.5 w-1.5 rounded-full", c.tone.dot)} aria-hidden="true" />
      {c.label}
    </>
  );
  return link ? <Link href={`/kategorie/${c.id}`} className={cls}>{inner}</Link> : <span className={cls}>{inner}</span>;
}
