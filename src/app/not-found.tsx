import Link from "next/link";
import { PrismMark } from "@/components/PrismLogo";

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-28 text-center">
      <PrismMark className="h-12 w-12" />
      <h1 className="mt-6 font-serif text-4xl font-semibold">Seite nicht gefunden</h1>
      <p className="mt-3 text-ink-soft">Diese Seite gibt es nicht – oder noch nicht. Im Prototyp sind acht Beispielthemen enthalten.</p>
      <Link href="/" className="mt-6 rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-white">Zum Überblick</Link>
    </div>
  );
}
