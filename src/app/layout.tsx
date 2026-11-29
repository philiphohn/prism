import type { Metadata } from "next";
import { Inter, Newsreader } from "next/font/google";
import { DemoBanner } from "@/components/DemoBanner";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const newsreader = Newsreader({ subsets: ["latin"], variable: "--font-newsreader", display: "swap", style: ["normal", "italic"] });

export const metadata: Metadata = {
  title: { default: "PRISM – Verstehen, was die Welt bewegt.", template: "%s · PRISM" },
  description:
    "PRISM ist eine Open-Source-Plattform für verständliche, transparente und überprüfbare Wissensvermittlung zu aktuellen Themen. Prototyp mit Demo-Daten.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="de" className={`${inter.variable} ${newsreader.variable}`}>
      <body className="min-h-screen font-sans">
        <a href="#inhalt" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-ink focus:px-4 focus:py-2 focus:text-white">
          Zum Inhalt springen
        </a>
        <DemoBanner />
        <SiteHeader />
        <main id="inhalt">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
