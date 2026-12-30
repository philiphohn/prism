import { NextResponse, type NextRequest } from "next/server";

/**
 * Passwortschutz für das Live-Themenradar (Basic Auth).
 *
 * Solange die Quellenauswahl nicht beschlossen ist, soll sie nicht öffentlich sichtbar sein.
 * Das Passwort steht in der Umgebungsvariable PRISM_LIVE_PASSWORD (bei Vercel eintragen).
 * Ohne Passwort ist die Seite nur in der lokalen Entwicklung (npm run dev) erreichbar.
 */
export const config = { matcher: ["/redaktion/live", "/redaktion/live/:path*"] };

function safeEqual(a: string, b: string): boolean {
  let diff = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return diff === 0;
}

function password(header: string | null): string | null {
  const [scheme, encoded] = (header ?? "").split(" ");
  if (scheme !== "Basic" || !encoded) return null;
  try {
    const decoded = new TextDecoder().decode(Uint8Array.from(atob(encoded), (c) => c.charCodeAt(0)));
    return decoded.slice(decoded.indexOf(":") + 1);
  } catch {
    return null;
  }
}

export function middleware(req: NextRequest) {
  const expected = process.env.PRISM_LIVE_PASSWORD;
  if (!expected) {
    if (process.env.NODE_ENV === "development") return NextResponse.next();
    return new NextResponse("Das Live-Radar ist nicht freigeschaltet (PRISM_LIVE_PASSWORD fehlt).", { status: 503 });
  }
  const given = password(req.headers.get("authorization"));
  if (given !== null && safeEqual(given, expected)) return NextResponse.next();
  return new NextResponse("Anmeldung erforderlich.", {
    status: 401,
    headers: { "WWW-Authenticate": 'Basic realm="PRISM Live-Radar", charset="UTF-8"' },
  });
}
