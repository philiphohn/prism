import { EVIDENCE, EVIDENCE_ORDER } from "@/lib/taxonomy";
import { EvidenceBadge } from "./EvidenceBadge";

export function EvidenceLegend({ columns = 5 }: { columns?: 3 | 5 }) {
  return (
    <ul className={columns === 5 ? "grid gap-3 sm:grid-cols-2 lg:grid-cols-5" : "grid gap-3 sm:grid-cols-2 lg:grid-cols-3"}>
      {EVIDENCE_ORDER.map((id) => (
        <li key={id} className="card p-4">
          <EvidenceBadge level={id} />
          <p className="mt-2.5 text-sm leading-relaxed text-ink-soft">{EVIDENCE[id].description}</p>
        </li>
      ))}
    </ul>
  );
}
