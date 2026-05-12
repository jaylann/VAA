import Link from "next/link";
import { dataset } from "@/data/theses";
import { mdbDataset } from "@/data/mdbs";
import { PARTIES, PARTY_ORDER } from "@/lib/parties";
import { aggregatePartyStats } from "@/lib/transparency";

export default function PartiesIndexPage() {
  const allMdbs = Object.values(mdbDataset.mdbs);
  const agg = aggregatePartyStats(allMdbs, dataset.theses);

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
          href="/mdbs"
          className="kicker hover:text-[color:var(--color-alarm)] transition-colors"
        >
          Alle MdB →
        </Link>
      </header>

      <section className="flex-1 px-6 sm:px-10 py-12 sm:py-20 max-w-[1400px] w-full mx-auto">
        <div className="flex flex-col gap-4 mb-12 max-w-[60ch]">
          <span className="kicker">Transparenz-Engine · Fraktionen</span>
          <h1
            className="serif font-medium leading-[0.95] tracking-[-0.015em]"
            style={{ fontSize: "clamp(2.5rem, 7vw, 5rem)" }}
          >
            Was hat <em className="italic">welche Fraktion</em> versprochen — und wie hat sie gestimmt?
          </h1>
          <p className="text-base leading-relaxed text-[color:var(--color-ink-soft)]">
            Pro Fraktion: jedes Wahlversprechen aus dem Programm 2025, die tatsächliche Stimme im Plenum, und welche Abgeordneten ausgeschert sind.
          </p>
        </div>

        <ol className="flex flex-col">
          {PARTY_ORDER.map((key, i) => {
            const meta = PARTIES[key];
            const a = agg[key];
            return (
              <li
                key={key}
                className="border-t border-[color:var(--color-hairline)]/30 last:border-b"
              >
                <Link
                  href={`/party/${key}`}
                  className="grid grid-cols-[8px_1fr_auto_auto] gap-4 sm:gap-8 items-center py-8 sm:py-10 hover:bg-[color:var(--color-paper-2)]/60 transition-colors px-2"
                >
                  <span
                    aria-hidden="true"
                    className="block w-2 self-stretch min-h-[60px]"
                    style={{ background: meta.color }}
                  />
                  <div className="flex flex-col gap-2 min-w-0">
                    <div className="flex items-baseline gap-3 flex-wrap">
                      <span
                        className="serif font-medium leading-none"
                        style={{ fontSize: "clamp(1.75rem, 4vw, 3rem)" }}
                      >
                        {meta.short}
                      </span>
                      <span className="kicker">
                        Rang {String(i + 1).padStart(2, "0")} · {a?.mdbCount ?? 0} MdB
                      </span>
                    </div>
                    <span className="text-sm text-[color:var(--color-ink-soft)]">
                      {meta.long}
                    </span>
                  </div>
                  <div className="flex flex-col items-end gap-1 text-right">
                    <span className="kicker text-[10px]">Ø Treue</span>
                    <span className="serif font-medium tabular-nums" style={{ fontSize: "clamp(1.25rem, 2.5vw, 1.75rem)" }}>
                      {a?.avgLoyaltyPct ?? 0}
                      <span className="text-[color:var(--color-ink-soft)] text-sm align-top ml-0.5">
                        %
                      </span>
                    </span>
                  </div>
                  <div className="flex flex-col items-end gap-1 text-right min-w-[80px]">
                    <span className="kicker text-[10px]">Wahlbrüche</span>
                    <span
                      className="serif font-medium tabular-nums"
                      style={{
                        fontSize: "clamp(1.25rem, 2.5vw, 1.75rem)",
                        color:
                          (a?.brokenPromises ?? 0) > 0
                            ? "var(--color-alarm)"
                            : "var(--color-ink-soft)",
                      }}
                    >
                      {a?.brokenPromises ?? 0}
                      <span className="text-[color:var(--color-ink-soft)] text-sm align-top ml-0.5">
                        / {dataset.theses.length}
                      </span>
                    </span>
                  </div>
                </Link>
              </li>
            );
          })}
        </ol>
      </section>

      <footer className="border-t border-[color:var(--color-hairline)]/30 px-6 sm:px-10 py-5 flex items-center justify-between">
        <span className="kicker">Daten: abgeordnetenwatch.de · CC0</span>
        <span className="kicker">{Object.keys(mdbDataset.mdbs).length} Abgeordnete</span>
      </footer>
    </main>
  );
}
