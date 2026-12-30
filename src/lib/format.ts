const dateFmt = new Intl.DateTimeFormat("de-DE", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Berlin" });
const shortFmt = new Intl.DateTimeFormat("de-DE", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "Europe/Berlin" });
const timeFmt = new Intl.DateTimeFormat("de-DE", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Berlin" });
const dayTimeFmt = new Intl.DateTimeFormat("de-DE", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Berlin" });

export const formatDate = (iso: string) => dateFmt.format(new Date(iso));
export const formatShortDate = (iso: string) => shortFmt.format(new Date(iso));
export const formatDateTime = (iso: string) => `${shortFmt.format(new Date(iso))}, ${timeFmt.format(new Date(iso))} Uhr`;
/** Kurzform „30.12., 10:23“ */
export const formatDayTime = (iso: string) => dayTimeFmt.format(new Date(iso));

/** Relative Zeitangabe gegenüber dem fixen Demo-Stichtag (vermeidet Hydration-Unterschiede) */
export const DEMO_NOW = new Date("2026-11-29T10:00:00+01:00");

export function formatRelative(iso: string): string {
  const diffMin = Math.round((DEMO_NOW.getTime() - new Date(iso).getTime()) / 60000);
  if (diffMin < 60) return `vor ${Math.max(diffMin, 1)} Min.`;
  const h = Math.round(diffMin / 60);
  if (h < 24) return `vor ${h} Std.`;
  const d = Math.round(h / 24);
  return d === 1 ? "gestern" : `vor ${d} Tagen`;
}

export const cn = (...cls: (string | false | null | undefined)[]) => cls.filter(Boolean).join(" ");
