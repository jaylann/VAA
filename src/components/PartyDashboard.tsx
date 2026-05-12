import Link from "next/link";
import type { FraktionKey, MdbDetail, Thesis } from "@/lib/types";
import { PARTIES } from "@/lib/parties";
import {
  aggregatePartyStats,
  computeFractionDissentByThesis,
  rankMdbsByDissent,
} from "@/lib/transparency";

type Props = {
  party: FraktionKey;
  theses: Thesis[];
  mdbs: MdbDetail[];
};

function PositionPill({ position }: { position: "yes" | "no" | "split" }) {
  if (position === "yes")
    return (
      <span
        className="inline-flex items-center px-2.5 py-1 serif text-sm font-semibold border"
        style={{
          background: "var(--color-ink)",
          color: "var(--color-paper)",
          borderColor: "var(--color-ink)",
        }}
      >
        Ja
      </span>
    );
  if (position === "no")
    return (
      <span
        className="inline-flex items-center px-2.5 py-1 serif text-sm font-semibold border"
        style={{
          background: "var(--color-paper)",
          color: "var(--color-ink)",
          borderColor: "var(--color-ink)",
        }}
      >
        Nein
      </span>
    );
  return (
    <span
      className="inline-flex items-center px-2.5 py-1 serif text-sm font-semibold border"
      style={{
        background: "transparent",
        color: "var(--color-ink-soft)",
        borderColor: "var(--color-ink-soft)",
        borderStyle: "dashed",
      }}
    >
      Uneinig
    </span>
  );
}

export function PartyDashboard({ party, theses, mdbs }: Props) {
  const meta = PARTIES[party];
  const partyMdbs = mdbs.filter((m) => m.party === party);
  const aggregate = aggregatePartyStats(partyMdbs, theses)[party];
  const rebels = rankMdbsByDissent(partyMdbs, theses, party, 5);

  return (
    <article className="flex flex-col gap-12">
      <header className="grid grid-cols-[10px_1fr] gap-6 items-end border-b border-[color:var(--color-hairline)]/30 pb-8">
        <span
          aria-hidden="true"
          className="block w-2.5 self-stretch min-h-[80px]"
          style={{ background: meta.color }}
        />
        <div className="flex flex-col gap-2">
          <span className="kicker">Fraktion · 21. Wahlperiode</span>
          <h1
            className="serif font-medium leading-[0.95] tracking-[-0.015em]"
            style={{ fontSize: "clamp(2.5rem, 7vw, 5rem)" }}
          >
            {meta.long}
          </h1>
          <div className="kicker flex flex-wrap gap-x-5 gap-y-1 mt-2">
            <span>{aggregate?.mdbCount ?? 0} Abgeordnete</span>
            <span>·</span>
            <span>{meta.seats} Sitze (offiziell)</span>
            <span>·</span>
            <span className="text-[color:var(--color-alarm)]">
              {aggregate?.brokenPromises ?? 0} Wahlbrüche
            </span>
          </div>
        </div>
      </header>

      <section className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-[color:var(--color-hairline)]/40">
        <div className="flex flex-col gap-2 bg-[color:var(--color-paper-2)]/30 px-5 py-5">
          <span className="kicker text-[color:var(--color-ink-soft)]">
            Ø Fraktionstreue
          </span>
          <span
            className="serif font-medium tabular-nums leading-none"
            style={{ fontSize: "clamp(2rem, 4.5vw, 3rem)" }}
          >
            {aggregate?.avgLoyaltyPct ?? 0}
            <span className="text-[color:var(--color-ink-soft)] text-base align-top ml-1">
              %
            </span>
          </span>
          <span className="kicker text-[10px] text-[color:var(--color-ink-soft)]">
            Mittel über alle MdB
          </span>
        </div>
        <div className="flex flex-col gap-2 bg-[color:var(--color-paper-2)]/30 px-5 py-5">
          <span className="kicker text-[color:var(--color-ink-soft)]">
            Ø Wahlversprechen-Treue
          </span>
          <span
            className="serif font-medium tabular-nums leading-none"
            style={{ fontSize: "clamp(2rem, 4.5vw, 3rem)" }}
          >
            {aggregate?.avgPromisePct ?? 0}
            <span className="text-[color:var(--color-ink-soft)] text-base align-top ml-1">
              %
            </span>
          </span>
          <span className="kicker text-[10px] text-[color:var(--color-ink-soft)]">
            Stimme vs. Wahlprogramm
          </span>
        </div>
        <div className="flex flex-col gap-2 bg-[color:var(--color-paper-2)]/30 px-5 py-5">
          <span className="kicker text-[color:var(--color-ink-soft)]">
            Abweichungen gesamt
          </span>
          <span
            className="serif font-medium tabular-nums leading-none"
            style={{ fontSize: "clamp(2rem, 4.5vw, 3rem)" }}
          >
            {aggregate?.totalDissents ?? 0}
          </span>
          <span className="kicker text-[10px] text-[color:var(--color-ink-soft)]">
            Summe aller MdB-Brüche
          </span>
        </div>
        <div className="flex flex-col gap-2 bg-[color:var(--color-paper-2)]/30 px-5 py-5">
          <span className="kicker text-[color:var(--color-ink-soft)]">
            Wahlbrüche (Fraktion)
          </span>
          <span
            className="serif font-medium tabular-nums leading-none"
            style={{
              fontSize: "clamp(2rem, 4.5vw, 3rem)",
              color: "var(--color-alarm)",
            }}
          >
            {aggregate?.brokenPromises ?? 0}
            <span className="text-[color:var(--color-ink-soft)] text-base align-top ml-1">
              / {theses.length}
            </span>
          </span>
          <span className="kicker text-[10px] text-[color:var(--color-ink-soft)]">
            Versprechen vs. Stimme
          </span>
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <div className="kicker">
          Wahlversprechen · Stimme · Abweichler
        </div>
        <ol className="flex flex-col">
          {theses.map((t, i) => {
            const f = t.fractions[party];
            if (!f) return null;
            const breakdown = computeFractionDissentByThesis(t, partyMdbs, party);
            return (
              <li
                key={t.id}
                id={`these-${t.id}`}
                className="grid grid-cols-1 lg:grid-cols-[auto_1fr_auto_auto] gap-4 lg:gap-8 items-start py-6 border-t border-[color:var(--color-hairline)]/30 scroll-mt-20"
              >
                <span className="kicker text-[10px] tabular-nums whitespace-nowrap pt-1">
                  {String(i + 1).padStart(2, "0")} · {t.pollDate}
                </span>
                <div className="flex flex-col gap-2 min-w-0">
                  <span className="kicker text-[10px]">{t.topic}</span>
                  <span className="serif text-base sm:text-lg leading-snug">
                    {t.thesis}
                  </span>
                  {f.platformQuote && (
                    <blockquote
                      className="serif italic text-sm leading-snug border-l-2 pl-3 mt-2 text-[color:var(--color-ink-soft)]"
                      style={{
                        borderColor: f.broken
                          ? "var(--color-alarm)"
                          : "var(--color-hairline)",
                      }}
                    >
                      „{f.platformQuote}"
                      {f.platformSource && (
                        <span className="kicker text-[10px] mt-1 block not-italic">
                          {f.platformSource}
                        </span>
                      )}
                    </blockquote>
                  )}
                </div>
                <div className="flex flex-col items-start gap-2 lg:items-end">
                  <PositionPill position={f.position} />
                  {f.broken && (
                    <span
                      className="mono text-[10px] tracking-[0.08em] px-1.5 py-0.5 border"
                      style={{
                        color: "var(--color-alarm)",
                        borderColor: "var(--color-alarm)",
                      }}
                    >
                      WAHLBRUCH
                    </span>
                  )}
                </div>
                <div className="flex flex-col gap-1 mono text-[11px] tabular-nums min-w-[140px]">
                  <span>
                    Mit Fraktion:{" "}
                    <strong className="text-[color:var(--color-ink)]">
                      {breakdown.withParty}
                    </strong>
                  </span>
                  {breakdown.dissented > 0 && (
                    <span className="text-[color:var(--color-alarm)]">
                      Dagegen:{" "}
                      <strong>{breakdown.dissented}</strong>
                    </span>
                  )}
                  {breakdown.abstained > 0 && (
                    <span className="text-[color:var(--color-ink-soft)]">
                      Enthalten: {breakdown.abstained}
                    </span>
                  )}
                  {breakdown.noShow > 0 && (
                    <span className="text-[color:var(--color-ink-soft)]">
                      Abw.: {breakdown.noShow}
                    </span>
                  )}
                  {breakdown.dissenters.length > 0 && (
                    <details className="mt-1">
                      <summary className="cursor-pointer kicker text-[10px] hover:text-[color:var(--color-alarm)]">
                        Abweichler zeigen
                      </summary>
                      <ul className="flex flex-col gap-1 mt-2">
                        {breakdown.dissenters.map((m) => (
                          <li key={m.id}>
                            <Link
                              href={`/mdb/${m.id}`}
                              className="underline decoration-[color:var(--color-hairline)]/40 underline-offset-4 hover:decoration-[color:var(--color-alarm)] hover:text-[color:var(--color-alarm)]"
                            >
                              {m.name}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </details>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      </section>

      {rebels.length > 0 && (
        <section className="flex flex-col gap-4 border-t border-[color:var(--color-hairline)]/30 pt-8">
          <div className="kicker text-[color:var(--color-alarm)]">
            Lauteste Abweichler · Top {rebels.length}
          </div>
          <ol className="flex flex-col">
            {rebels.map(({ mdb, stats }, i) => (
              <li
                key={mdb.id}
                className="grid grid-cols-[auto_1fr_auto] gap-5 items-center py-4 border-t border-[color:var(--color-hairline)]/20 first:border-t-0"
              >
                <span className="mono text-xs text-[color:var(--color-ink-soft)] tabular-nums">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <Link
                  href={`/mdb/${mdb.id}`}
                  className="serif text-lg leading-tight hover:text-[color:var(--color-alarm)]"
                >
                  {mdb.name}
                  <span className="kicker text-[10px] ml-3 text-[color:var(--color-ink-soft)]">
                    {mdb.bundesland || "—"}
                  </span>
                </Link>
                <span className="mono text-xs tabular-nums text-[color:var(--color-alarm)]">
                  {stats.dissents.length} Abweich.
                </span>
              </li>
            ))}
          </ol>
        </section>
      )}
    </article>
  );
}
