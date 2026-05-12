import Link from "next/link";
import type {
  FractionEntry,
  IndividualVote,
  MdbDetail,
  Thesis,
} from "@/lib/types";
import { PARTIES } from "@/lib/parties";
import { buildMailto } from "@/lib/postcard";
import {
  computeMdbStats,
  divergesFromFraction,
} from "@/lib/transparency";
import { MdbStatsHeader } from "./MdbStatsHeader";

type Props = {
  mdb: MdbDetail;
  theses: Thesis[];
  role: "Direkt" | "Liste" | "Mandat";
  wahlkreisName?: string | null;
};

const voteLabel: Record<IndividualVote, string> = {
  yes: "Ja",
  no: "Nein",
  abstain: "Enthalten",
  no_show: "Nicht abgestimmt",
};

function initialsOf(name: string): string {
  return name
    .replace(/\(.*?\)/g, "")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();
}

function votePill(vote: IndividualVote) {
  const base =
    "inline-flex items-center px-2.5 py-1 mono text-[11px] border whitespace-nowrap";
  if (vote === "yes")
    return (
      <span
        className={base}
        style={{
          background: "var(--color-ink)",
          color: "var(--color-paper)",
          borderColor: "var(--color-ink)",
        }}
      >
        {voteLabel.yes}
      </span>
    );
  if (vote === "no")
    return (
      <span
        className={base}
        style={{
          background: "var(--color-paper)",
          color: "var(--color-ink)",
          borderColor: "var(--color-ink)",
        }}
      >
        {voteLabel.no}
      </span>
    );
  return (
    <span
      className={base}
      style={{
        background: "transparent",
        color: "var(--color-ink-soft)",
        borderColor: "var(--color-ink-soft)",
        borderStyle: "dashed",
      }}
    >
      {voteLabel[vote]}
    </span>
  );
}

function fractionPill(f: FractionEntry) {
  return (
    <span className="mono text-[10px] tracking-[0.06em] text-[color:var(--color-ink-soft)] whitespace-nowrap">
      Fraktion: {f.position === "yes" ? "Ja" : f.position === "no" ? "Nein" : "Uneinig"}
    </span>
  );
}

export function MdbProfile({ mdb, theses, role, wahlkreisName }: Props) {
  const party = PARTIES[mdb.party];
  const stats = computeMdbStats(mdb, theses);

  return (
    <article className="flex flex-col gap-10">
      <header className="grid grid-cols-[10px_auto_1fr] gap-5 items-center border-b border-[color:var(--color-hairline)]/30 pb-8">
        <span
          aria-hidden="true"
          className="block w-2.5 self-stretch min-h-[80px]"
          style={{ background: party.color }}
        />
        <div
          className="w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-[color:var(--color-paper)] border border-[color:var(--color-hairline)]/50 flex items-center justify-center serif text-2xl font-semibold tabular-nums overflow-hidden"
          aria-hidden="true"
        >
          {mdb.photoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={mdb.photoUrl}
              alt=""
              loading="lazy"
              className="w-full h-full object-cover"
            />
          ) : (
            initialsOf(mdb.name)
          )}
        </div>
        <div className="flex flex-col gap-1 min-w-0">
          <span className="kicker">
            {role}-Mandat ·{" "}
            <Link
              href={`/party/${party.key}`}
              className="hover:text-[color:var(--color-alarm)] underline decoration-[color:var(--color-hairline)]/40 underline-offset-4"
            >
              {party.short}
            </Link>
            {mdb.bundesland ? ` · ${mdb.bundesland}` : ""}
            {wahlkreisName ? ` · WK ${wahlkreisName}` : ""}
          </span>
          <h1
            className="serif font-medium leading-[1.05] tracking-[-0.01em]"
            style={{ fontSize: "clamp(2rem, 5vw, 3.5rem)" }}
          >
            {mdb.name}
          </h1>
          <div className="kicker text-[10px] mt-1 flex gap-3 flex-wrap">
            <a
              href={mdb.awUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="underline decoration-[color:var(--color-hairline)]/40 underline-offset-4 hover:decoration-[color:var(--color-alarm)]"
            >
              abgeordnetenwatch ↗
            </a>
            {mdb.email && (
              <a
                href={`mailto:${mdb.email}`}
                className="underline decoration-[color:var(--color-hairline)]/40 underline-offset-4 hover:decoration-[color:var(--color-alarm)]"
              >
                {mdb.email}
              </a>
            )}
          </div>
        </div>
      </header>

      <MdbStatsHeader stats={stats} />

      <section className="flex flex-col gap-4">
        <div className="kicker">Stimmverhalten · {theses.length} Abstimmungen</div>
        <ol className="flex flex-col">
          {theses.map((t, i) => {
            const vote = mdb.votes[t.pollId];
            const fraction = t.fractions[mdb.party];
            if (!vote || !fraction) {
              return (
                <li
                  key={t.id}
                  className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-3 sm:gap-6 items-center px-1 py-4 border-t border-[color:var(--color-hairline)]/20"
                >
                  <div className="flex flex-col gap-1 min-w-0">
                    <span className="kicker text-[10px]">
                      These {String(i + 1).padStart(2, "0")} · {t.topic}
                    </span>
                    <span className="text-sm leading-snug">{t.thesis}</span>
                  </div>
                  <span className="kicker text-[10px] text-[color:var(--color-ink-soft)]">
                    Keine Daten
                  </span>
                </li>
              );
            }
            const diverged = divergesFromFraction(vote, fraction);
            const keptPromise =
              fraction.broken && fraction.promisedPosition === vote;
            const mailto = buildMailto(mdb, t, fraction);

            return (
              <li
                key={t.id}
                className="grid grid-cols-1 sm:grid-cols-[1fr_auto_auto_auto] gap-3 sm:gap-6 items-center px-1 py-4 border-t border-[color:var(--color-hairline)]/20"
              >
                <div className="flex flex-col gap-1 min-w-0">
                  <span className="kicker text-[10px]">
                    These {String(i + 1).padStart(2, "0")} · {t.topic} · {t.pollDate}
                  </span>
                  <Link
                    href={`/party/${party.key}#these-${t.id}`}
                    className="text-sm leading-snug hover:text-[color:var(--color-alarm)]"
                  >
                    {t.thesis}
                  </Link>
                  <div className="flex items-center gap-3 mt-1">
                    {fractionPill(fraction)}
                    {fraction.broken && (
                      <span
                        className="mono text-[9px] tracking-[0.08em] px-1.5 py-0.5 border"
                        style={{
                          color: "var(--color-alarm)",
                          borderColor: "var(--color-alarm)",
                        }}
                      >
                        WAHLBRUCH (FRAKTION)
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex flex-col items-end gap-1">
                  {votePill(vote)}
                </div>
                <div className="flex flex-col items-end gap-1 min-w-[160px]">
                  {diverged && (
                    <span
                      className="mono text-[10px] tracking-[0.08em] px-1.5 py-0.5 border"
                      style={{
                        color: "var(--color-alarm)",
                        borderColor: "var(--color-alarm)",
                      }}
                    >
                      BRACH MIT FRAKTION
                    </span>
                  )}
                  {keptPromise && (
                    <span
                      className="mono text-[10px] tracking-[0.08em] px-1.5 py-0.5 border"
                      style={{
                        color: "#1FA12C",
                        borderColor: "#1FA12C",
                      }}
                    >
                      VERSPRECHEN GEHALTEN
                    </span>
                  )}
                </div>
                <a
                  href={mailto}
                  className="kicker text-[10px] underline decoration-[color:var(--color-hairline)]/40 underline-offset-4 hover:decoration-[color:var(--color-alarm)] whitespace-nowrap"
                >
                  Brief ↗
                </a>
              </li>
            );
          })}
        </ol>
      </section>

      {(stats.dissents.length > 0 || stats.individualPromiseKeeps.length > 0) && (
        <section className="border-t border-[color:var(--color-hairline)]/30 pt-8 grid grid-cols-1 md:grid-cols-2 gap-8">
          {stats.dissents.length > 0 && (
            <div className="flex flex-col gap-3">
              <span className="kicker text-[color:var(--color-alarm)]">
                Abweichungen von der Fraktion
              </span>
              <ul className="flex flex-col gap-2">
                {stats.dissents.map((t) => (
                  <li key={t.id} className="text-sm leading-snug">
                    <span className="kicker text-[10px]">{t.topic}</span>
                    <br />
                    {t.thesis}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {stats.individualPromiseKeeps.length > 0 && (
            <div className="flex flex-col gap-3">
              <span
                className="kicker"
                style={{ color: "#1FA12C" }}
              >
                Versprechen persönlich gehalten
              </span>
              <ul className="flex flex-col gap-2">
                {stats.individualPromiseKeeps.map((t) => (
                  <li key={t.id} className="text-sm leading-snug">
                    <span className="kicker text-[10px]">{t.topic}</span>
                    <br />
                    {t.thesis}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}
    </article>
  );
}
