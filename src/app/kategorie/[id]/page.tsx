import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CategoryNav } from "@/components/CategoryNav";
import { KnowledgeCard } from "@/components/KnowledgeCard";
import { getTopics } from "@/lib/api";
import { CATEGORIES } from "@/lib/taxonomy";
import type { CategoryId } from "@/lib/types";
import { cn } from "@/lib/format";

export function generateStaticParams() {
  return CATEGORIES.map((c) => ({ id: c.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const c = CATEGORIES.find((x) => x.id === id);
  return c ? { title: c.label, description: c.description } : {};
}

export default async function CategoryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const cat = CATEGORIES.find((c) => c.id === id);
  if (!cat) notFound();
  const all = await getTopics();
  const topics = all.filter((t) => t.category === (id as CategoryId));
  const counts = all.reduce<Record<string, number>>((acc, t) => ({ ...acc, [t.category]: (acc[t.category] ?? 0) + 1 }), {});

  return (
    <>
      <section className={cn("border-b", cat.tone.soft, cat.tone.ring)}>
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
          <p className={cn("eyebrow flex items-center gap-2", cat.tone.ink)}>
            <span className={cn("h-2 w-2 rounded-full", cat.tone.dot)} aria-hidden="true" /> Kategorie
          </p>
          <h1 className="mt-3 font-serif text-5xl font-semibold tracking-tight">{cat.label}</h1>
          <p className="mt-4 max-w-2xl text-lg text-ink-soft">{cat.description}</p>
        </div>
      </section>
      <section className="mx-auto max-w-7xl px-4 pt-10 sm:px-6">
        <CategoryNav active={cat.id} counts={counts} />
        {topics.length ? (
          <div className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {topics.map((t) => <KnowledgeCard key={t.slug} topic={t} />)}
          </div>
        ) : (
          <div className="mt-8 rounded-2xl border border-dashed border-line p-10 text-center">
            <p className="font-serif text-xl font-semibold">Aktuell keine Themen in dieser Kategorie</p>
            <p className="mt-2 text-sm text-ink-soft">
              Ein Thema erscheint, sobald es von mehreren Nachrichtenquellen aufgegriffen und redaktionell geprüft wurde.
            </p>
          </div>
        )}
        <p className="mt-10 text-center text-sm text-muted">
          {topics.length} {topics.length === 1 ? "Thema" : "Themen"} in {cat.label} · Kein endloses Scrollen.
        </p>
      </section>
    </>
  );
}
