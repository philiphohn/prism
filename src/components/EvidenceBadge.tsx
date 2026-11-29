import { ArrowUpRight, Check, Quote, Split, CircleDashed } from "lucide-react";
import { EVIDENCE } from "@/lib/taxonomy";
import type { EvidenceLevel } from "@/lib/types";
import { cn } from "@/lib/format";

const ICONS = { check: Check, half: CircleDashed, split: Split, arrow: ArrowUpRight, quote: Quote };

export function EvidenceIcon({ level, className = "h-3 w-3" }: { level: EvidenceLevel; className?: string }) {
  const Icon = ICONS[EVIDENCE[level].symbol];
  return <Icon className={className} aria-hidden="true" strokeWidth={2.4} />;
}

export function EvidenceBadge({ level, size = "sm", short = false, className }: { level: EvidenceLevel; size?: "xs" | "sm"; short?: boolean; className?: string }) {
  const e = EVIDENCE[level];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 whitespace-nowrap rounded-full border font-medium",
        size === "xs" ? "px-1.5 py-px text-[11px]" : "px-2.5 py-0.5 text-xs",
        e.classes, className,
      )}
      title={e.description}
    >
      <EvidenceIcon level={level} />
      {short ? e.short : e.label}
    </span>
  );
}
