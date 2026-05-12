import Link from "next/link";
import { notFound } from "next/navigation";
import { dataset } from "@/data/theses";
import { mdbDataset } from "@/data/mdbs";
import { PARTY_ORDER } from "@/lib/parties";
import type { FraktionKey } from "@/lib/types";
import { PartyDashboard } from "@/components/PartyDashboard";

export function generateStaticParams() {
  return PARTY_ORDER.map((key) => ({ key }));
}

interface PageProps {
  params: Promise<{ key: string }>;
}

export default async function PartyPage({ params }: PageProps) {
  const { key } = await params;
  if (!PARTY_ORDER.includes(key as FraktionKey)) notFound();
  const allMdbs = Object.values(mdbDataset.mdbs);

  return (
    <main className="min-h-screen flex flex-col">
      <header className="border-b border-[color:var(--color-hairline)]/30 px-6 sm:px-10 py-5 flex items-center justify-between gap-4">
        <Link
          href="/"
          className="kicker hover:text-[color:var(--color-alarm)] transition-colors"
        >
          VAA · 21. Wahlperiode
        </Link>
        <Link
          href="/parties"
          className="kicker hover:text-[color:var(--color-alarm)] transition-colors"
        >
          ← Alle Fraktionen
        </Link>
      </header>

      <div className="flex-1 px-6 sm:px-10 py-12 sm:py-16 max-w-[1200px] w-full mx-auto">
        <PartyDashboard
          party={key as FraktionKey}
          theses={dataset.theses}
          mdbs={allMdbs}
        />
      </div>

      <footer className="border-t border-[color:var(--color-hairline)]/30 px-6 sm:px-10 py-5 flex items-center justify-between">
        <span className="kicker">Daten: abgeordnetenwatch.de · CC0</span>
        <span className="kicker">Wahlprogramme 2025 · §51 UrhG (Zitat)</span>
      </footer>
    </main>
  );
}
