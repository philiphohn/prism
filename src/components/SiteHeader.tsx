"use client";

import { Info, Menu, Search, ShieldCheck, X } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useId, useState, type FormEvent } from "react";
import { cn } from "@/lib/format";
import { PrismLogo } from "./PrismLogo";

/** Themen-Navigation: Überblick und Kategorien (aktiv als Pille) */
export const TOPIC_NAV = [
  { href: "/", label: "Überblick" },
  { href: "/kategorie/politik", label: "Politik" },
  { href: "/kategorie/gesellschaft", label: "Gesellschaft" },
  { href: "/kategorie/wirtschaft", label: "Wirtschaft" },
  { href: "/kategorie/wissenschaft", label: "Wissenschaft" },
  { href: "/kategorie/technologie", label: "Technologie" },
];

/** Projekt-Navigation: Seiten über PRISM selbst (aktiv als Unterstrich) */
export const META_NAV = [
  { href: "/governance", label: "Governance", icon: ShieldCheck },
  { href: "/ueber", label: "Über PRISM", icon: Info },
];

function SearchForm({ onDone, autoFocus }: { onDone?: () => void; autoFocus?: boolean }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const id = useId();
  const submit = (e: FormEvent) => {
    e.preventDefault();
    router.push(`/suche?q=${encodeURIComponent(q.trim())}`);
    onDone?.();
  };
  return (
    <form role="search" onSubmit={submit} className="relative">
      <label htmlFor={id} className="sr-only">Themen durchsuchen</label>
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
      <input
        id={id}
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
  const [searchOpen, setSearchOpen] = useState(false);
  useEffect(() => {
    setOpen(false);
    setSearchOpen(false);
  }, [pathname]);

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  return (
    <header className="sticky top-0 z-40 border-b border-line/80 bg-paper/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-3.5 sm:px-6 xl:gap-6">
        <Link href="/" aria-label="PRISM – zur Startseite" className="shrink-0">
          <PrismLogo />
        </Link>
        <nav aria-label="Themen" className="hidden lg:block">
          <ul className="flex items-center gap-0.5 xl:gap-1">
            {TOPIC_NAV.map((n) => (
              <li key={n.href}>
                <Link
                  href={n.href}
                  aria-current={isActive(n.href) ? "page" : undefined}
                  className={cn(
                    "whitespace-nowrap rounded-full px-2.5 py-1.5 text-sm transition-colors xl:px-3",
                    isActive(n.href) ? "bg-ink text-white" : "text-ink-soft hover:bg-line-soft hover:text-ink",
                  )}
                >
                  {n.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="ml-auto hidden min-w-0 md:block md:w-64 lg:hidden nav:ml-0 nav:block nav:w-auto nav:max-w-60 nav:flex-1">
          <SearchForm />
        </div>
        {/* Bei knapper Breite (lg bis Breakpoint „nav“, 1200 px) passt das Suchfeld nicht neben alle Navigationspunkte */}
        <button
          className={cn(
            "hidden rounded-full border border-line p-2 text-ink-soft hover:bg-line-soft hover:text-ink lg:block nav:hidden",
            searchOpen && "bg-line-soft text-ink",
          )}
          onClick={() => setSearchOpen((v) => !v)}
          aria-expanded={searchOpen}
          aria-controls="header-search"
          aria-label={searchOpen ? "Suche schließen" : "Suche öffnen"}
        >
          {searchOpen ? <X className="h-4 w-4" /> : <Search className="h-4 w-4" />}
        </button>
        <nav aria-label="Über das Projekt" className="hidden lg:block">
          <ul className="flex items-center gap-4 border-l border-line pl-4 xl:gap-5 xl:pl-6">
            {META_NAV.map((n) => (
              <li key={n.href}>
                <Link
                  href={n.href}
                  aria-current={isActive(n.href) ? "page" : undefined}
                  className={cn(
                    "group relative flex items-center gap-1.5 whitespace-nowrap py-1.5 text-sm transition-colors",
                    isActive(n.href) ? "font-medium text-ink" : "text-ink-soft hover:text-ink",
                  )}
                >
                  <n.icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {n.label}
                  <span
                    className={cn(
                      "prism-gradient absolute inset-x-0 -bottom-0.5 h-0.5 rounded-full transition-opacity",
                      isActive(n.href) ? "opacity-100" : "opacity-0 group-hover:opacity-40",
                    )}
                    aria-hidden="true"
                  />
                </Link>
              </li>
            ))}
          </ul>
        </nav>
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
      {searchOpen && (
        <div id="header-search" className="hidden border-t border-line/80 lg:block nav:hidden">
          <div className="mx-auto max-w-7xl px-4 py-3 sm:px-6">
            <SearchForm autoFocus onDone={() => setSearchOpen(false)} />
          </div>
        </div>
      )}
      <div className="prism-gradient h-px opacity-70" aria-hidden="true" />
      {open && (
        <div id="mobile-nav" className="border-b border-line bg-paper px-4 pb-5 pt-3 lg:hidden">
          <div className="mb-3 md:hidden"><SearchForm onDone={() => setOpen(false)} /></div>
          <nav aria-label="Themen (mobil)">
            <ul className="grid grid-cols-2 gap-1">
              {TOPIC_NAV.map((n) => (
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
          <nav aria-label="Über das Projekt (mobil)" className="mt-3 border-t border-line pt-3">
            <ul className="grid grid-cols-2 gap-1">
              {META_NAV.map((n) => (
                <li key={n.href}>
                  <Link
                    href={n.href}
                    aria-current={isActive(n.href) ? "page" : undefined}
                    className={cn(
                      "flex items-center gap-2 border-l-2 px-3 py-2.5 text-sm",
                      isActive(n.href) ? "border-violet-accent font-medium text-ink" : "border-transparent text-ink-soft hover:text-ink",
                    )}
                  >
                    <n.icon className="h-4 w-4 shrink-0" aria-hidden="true" />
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
