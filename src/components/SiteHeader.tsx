"use client";

import { Menu, Search, X } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { cn } from "@/lib/format";
import { PrismLogo } from "./PrismLogo";

export const NAV = [
  { href: "/", label: "Überblick" },
  { href: "/kategorie/politik", label: "Politik" },
  { href: "/kategorie/gesellschaft", label: "Gesellschaft" },
  { href: "/kategorie/wirtschaft", label: "Wirtschaft" },
  { href: "/kategorie/wissenschaft", label: "Wissenschaft" },
  { href: "/kategorie/technologie", label: "Technologie" },
  { href: "/governance", label: "Governance" },
  { href: "/ueber", label: "Über Prism" },
];

function SearchForm({ onDone, autoFocus }: { onDone?: () => void; autoFocus?: boolean }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const submit = (e: FormEvent) => {
    e.preventDefault();
    router.push(`/suche?q=${encodeURIComponent(q.trim())}`);
    onDone?.();
  };
  return (
    <form role="search" onSubmit={submit} className="relative">
      <label htmlFor="site-search" className="sr-only">Themen durchsuchen</label>
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
      <input
        id="site-search"
        type="search"
        value={q}
        autoFocus={autoFocus}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Thema suchen …"
        className="w-full rounded-full border border-line bg-paper py-2 pl-9 pr-4 text-sm placeholder:text-muted focus:border-violet-accent focus:bg-surface focus:outline-none"
      />
    </form>
  );
}

export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [pathname]);

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  return (
    <header className="sticky top-0 z-40 border-b border-line/80 bg-paper/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center gap-6 px-4 py-3.5 sm:px-6">
        <Link href="/" aria-label="PRISM – zur Startseite" className="shrink-0">
          <PrismLogo />
        </Link>
        <nav aria-label="Hauptnavigation" className="hidden flex-1 lg:block">
          <ul className="flex items-center gap-1">
            {NAV.map((n) => (
              <li key={n.href}>
                <Link
                  href={n.href}
                  aria-current={isActive(n.href) ? "page" : undefined}
                  className={cn(
                    "rounded-full px-3 py-1.5 text-sm transition-colors",
                    isActive(n.href) ? "bg-ink text-white" : "text-ink-soft hover:bg-line-soft hover:text-ink",
                  )}
                >
                  {n.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="ml-auto hidden w-56 md:block">
          <SearchForm />
        </div>
        <button
          className="ml-auto rounded-full p-2 text-ink hover:bg-line-soft md:ml-0 lg:hidden"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-controls="mobile-nav"
          aria-label={open ? "Menü schließen" : "Menü öffnen"}
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>
      <div className="prism-gradient h-px opacity-70" aria-hidden="true" />
      {open && (
        <div id="mobile-nav" className="border-b border-line bg-paper px-4 pb-5 pt-3 lg:hidden">
          <div className="mb-3 md:hidden"><SearchForm onDone={() => setOpen(false)} /></div>
          <nav aria-label="Mobile Navigation">
            <ul className="grid grid-cols-2 gap-1">
              {NAV.map((n) => (
                <li key={n.href}>
                  <Link
                    href={n.href}
                    aria-current={isActive(n.href) ? "page" : undefined}
                    className={cn("block rounded-xl px-3 py-2.5 text-sm", isActive(n.href) ? "bg-ink text-white" : "text-ink-soft hover:bg-line-soft")}
                  >
                    {n.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      )}
    </header>
  );
}
