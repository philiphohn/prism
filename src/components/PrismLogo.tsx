export function PrismMark({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="prism-face" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#efeaf9" />
        </linearGradient>
      </defs>
      {/* einfallender Lichtstrahl */}
      <path d="M1 22.5 L14 20" stroke="#1c1e26" strokeWidth="1.6" strokeLinecap="round" />
      {/* Spektrum */}
      <path d="M24 18.2 L39 13" stroke="#a594e6" strokeWidth="2" strokeLinecap="round" />
      <path d="M24.6 20 L39 17.6" stroke="#86b6ea" strokeWidth="2" strokeLinecap="round" />
      <path d="M25 21.8 L39 22.2" stroke="#7fcaae" strokeWidth="2" strokeLinecap="round" />
      <path d="M25.3 23.5 L39 26.8" stroke="#eebb6e" strokeWidth="2" strokeLinecap="round" />
      <path d="M25.6 25.2 L39 31.4" stroke="#ec9fae" strokeWidth="2" strokeLinecap="round" />
      {/* Prisma */}
      <path d="M20 6 L32 31 H8 Z" fill="url(#prism-face)" stroke="#1c1e26" strokeWidth="1.8" strokeLinejoin="round" />
    </svg>
  );
}

export function PrismLogo() {
  return (
    <span className="flex items-center gap-2.5">
      <PrismMark />
      <span className="font-serif text-[1.45rem] font-semibold tracking-[0.02em] text-ink">PRISM</span>
    </span>
  );
}
