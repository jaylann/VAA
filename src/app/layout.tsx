import type { Metadata } from "next";
import { Fraunces, Geist, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import RouteTransition from "@/components/RouteTransition";

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  axes: ["opsz"],
  display: "swap",
});

const geist = Geist({
  subsets: ["latin"],
  variable: "--font-geist",
  display: "swap",
});

const jet = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono-jet",
  display: "swap",
});

export const metadata: Metadata = {
  title: "VAA · 21. Wahlperiode",
  description: "Die ehrlichste Wahlhilfe für den Merz-Bundestag.",
};

const TODAY = new Date().toLocaleDateString("de-DE", {
  day: "2-digit",
  month: "long",
  year: "numeric",
});

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="de"
      className={`${fraunces.variable} ${geist.variable} ${jet.variable}`}
    >
      <body className="font-sans antialiased min-h-screen flex flex-col">
        <div className="paper-grain" aria-hidden="true" />
        <SiteHeader />
        <main className="flex-1">
          <RouteTransition>{children}</RouteTransition>
        </main>
        <SiteFooter asOf={TODAY} />
      </body>
    </html>
  );
}
