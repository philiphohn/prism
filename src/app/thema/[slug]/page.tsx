import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TopicView } from "@/components/topic/TopicView";
import { getTopic, getTopics } from "@/lib/api";

export async function generateStaticParams() {
  return (await getTopics()).map((t) => ({ slug: t.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const topic = await getTopic((await params).slug);
  return topic ? { title: topic.title, description: topic.teaser } : {};
}

export default async function TopicPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const topic = await getTopic(slug);
  if (!topic) notFound();
  const all = await getTopics();
  const related = [
    ...all.filter((t) => t.slug !== slug && t.category === topic.category),
    ...all.filter((t) => t.slug !== slug && t.category !== topic.category),
  ].slice(0, 3);
  return <TopicView topic={topic} related={related} />;
}
