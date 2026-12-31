import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LiveDraftReview } from "@/components/editorial/LiveDraftReview";
import { loadDraft } from "@/lib/drafts";

export const metadata: Metadata = {
  title: "Entwurf prüfen",
  robots: { index: false },
};

export const dynamic = "force-dynamic";

export default async function DraftPage({ params }: { params: Promise<{ id: string }> }) {
  const draft = await loadDraft((await params).id);
  if (!draft) notFound();
  return <LiveDraftReview draft={draft} />;
}
