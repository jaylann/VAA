import Link from "next/link";
import { notFound } from "next/navigation";
import { dataset } from "@/data/theses";
import { mdbDataset } from "@/data/mdbs";
import { computeMdbStats } from "@/lib/transparency";
import { PARTIES } from "@/lib/parties";
import { MdbAvatar } from "@/components/MdbAvatar";
import { StatCounter } from "@/components/StatCounter";
import { MdbProfileTabs } from "@/components/MdbProfileTabs";
import { PersonaChat } from "@/components/PersonaChat";
import { MdbNarrativeTab } from "@/components/MdbNarrativeTab";
import {
  SpeechExpandable,
  type SpeechItem,
} from "@/components/SpeechExpandable";
import { divergesFromFraction } from "@/lib/transparency";
import { query } from "../../../../db/client";
import type { FraktionKey, IndividualVote, Thesis } from "@/lib/types";

export const revalidate = 3600;

interface PageProps {
  params: Promise<{ id: string }>;
}

interface SpeechRow {
  id: string;
  agenda_title: string | null;
  raw_text: string;
  date: string | null;
  pdf_url: string | null;
}

async function loadSpeeches(mdbId: number): Promise<SpeechItem[]> {
  try {
    const rows = await query<SpeechRow>(
      `SELECT s.id, s.agenda_title, s.raw_text, p.date::text AS date, p.pdf_url
       FROM speeches s
       JOIN protocols p ON p.id = s.protocol_id
       WHERE s.mdb_id = $1
       ORDER BY p.date DESC NULLS LAST
       LIMIT 12`,
      [mdbId],
    );
    return rows.map((r) => ({
      id: r.id,
      agendaTitle: r.agenda_title,
      rawText: r.raw_text,
      date: r.date,
      pdfUrl: r.pdf_url,
    }));
  } catch {
    return [];
  }
}

const voteLabel: Record<IndividualVote, string> = {
  yes: "Ja",
  no: "Nein",
  abstain: "Enthalten",
  no_show: "Nicht abgest.",
};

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

function VotesTable({
  theses,
  mdbVotes,
  party,
}: {
  theses: Thesis[];
  mdbVotes: Record<number, IndividualVote>;
  party: FraktionKey;
}) {
  return (
    <ol className="flex flex-col">
      {theses.map((t, i) => {
        const vote = mdbVotes[t.pollId];
        const fraction = t.fractions[party];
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
        const programPos =
          fraction.broken && fraction.promisedPosition
            ? fraction.promisedPosition
            : fraction.position;
        return (
          <li
            key={t.id}
            className="grid grid-cols-1 sm:grid-cols-[1fr_auto_auto_auto] gap-3 sm:gap-6 items-center px-1 py-4 border-t border-[color:var(--color-hairline)]/20"
          >
            <div className="flex flex-col gap-1 min-w-0">
              <span className="kicker text-[10px]">
                These {String(i + 1).padStart(2, "0")} · {t.topic} ·{" "}
                {t.pollDate}
              </span>
              <span className="text-sm leading-snug">{t.thesis}</span>
              <span className="mono text-[10px] text-[color:var(--color-ink-soft)] mt-1">
                Fraktion:{" "}
                <strong>
                  {fraction.position === "yes"
                    ? "Ja"
                    : fraction.position === "no"
                      ? "Nein"
                      : "Uneinig"}
                </strong>
                {" · "}Wahlprogramm:{" "}
                <strong>
                  {programPos === "yes"
                    ? "Ja"
                    : programPos === "no"
                      ? "Nein"
                      : "Uneinig"}
                </strong>
              </span>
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
              {fraction.broken && !keptPromise && (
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
            <a
              href={t.pollUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="kicker text-[10px] underline decoration-[color:var(--color-hairline)]/40 underline-offset-4 hover:decoration-[color:var(--color-alarm)] whitespace-nowrap"
            >
              Quelle ↗
            </a>
          </li>
        );
      })}
    </ol>
  );
}

export default async function MdbPage({ params }: PageProps) {
  const { id } = await params;
  const mdbId = Number(id);
  if (!Number.isFinite(mdbId)) notFound();
  const mdb = mdbDataset.mdbs[mdbId];
  if (!mdb) notFound();

  const wahlkreis =
    mdb.wahlkreisNr != null ? mdbDataset.wahlkreise[mdb.wahlkreisNr] : null;
  const role: "Direkt" | "Liste" | "Mandat" =
    wahlkreis?.direktMdbId === mdb.id
      ? "Direkt"
      : mdb.wahlkreisNr != null
        ? "Liste"
        : "Mandat";

  const party = PARTIES[mdb.party];
  const stats = computeMdbStats(mdb, dataset.theses);
  const attendancePct =
    stats.totalTheses === 0
      ? 0
      : Math.round((stats.attendance / stats.totalTheses) * 100);

  const speeches = await loadSpeeches(mdb.id);

  return (
    <div className="flex flex-col">
      {/* Hero strip */}
      <section className="border-b border-[color:var(--color-hairline)]/25">
        <div className="max-w-[1240px] mx-auto px-5 sm:px-10 py-10 sm:py-14">
          <div className="flex items-center justify-between mb-6">
            <Link
              href="/mdbs"
              className="kicker hover:text-[color:var(--color-alarm)] transition-colors"
            >
              ← Alle MdBs
            </Link>
            <a
              href={mdb.awUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="kicker hover:text-[color:var(--color-alarm)] transition-colors"
            >
              abgeordnetenwatch ↗
            </a>
          </div>

          <div
            className="relative pl-6 sm:pl-8"
            style={{
              borderLeft: `var(--rail-w) solid ${party.color}`,
            }}
          >
            <div className="flex flex-col md:flex-row items-start md:items-center gap-6 md:gap-10">
              <MdbAvatar
                photoUrl={mdb.photoUrl}
                name={mdb.name}
                party={mdb.party}
                size={120}
              />
              <div className="flex flex-col gap-3 min-w-0">
                <span className="kicker">
                  {role}-Mandat
                  {mdb.wahlkreisNr != null
                    ? ` · Wahlkreis ${mdb.wahlkreisNr}`
                    : ""}
                  {" · "}
                  <Link
                    href={`/party/${party.key}`}
                    className="hover:text-[color:var(--color-alarm)]"
                  >
                    {party.short}
                  </Link>
                </span>
                <h1 className="display-1 leading-[1.02]">{mdb.name}</h1>
                <p className="lede max-w-[60ch]">
                  {mdb.bundesland ? `${mdb.bundesland} · ` : ""}
                  Mitglied der {party.long} im 21. Deutschen Bundestag.
                  {wahlkreis ? ` Wahlkreis ${wahlkreis.name}.` : ""}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Stat strip */}
      <section className="border-b border-[color:var(--color-hairline)]/25 bg-[color:var(--color-paper-2)]/30">
        <div className="max-w-[1240px] mx-auto grid grid-cols-2 md:grid-cols-4 divide-x divide-[color:var(--color-hairline)]/25">
          <StatTile
            kicker="Fraktionstreue"
            value={stats.partyLoyaltyPct}
            suffix="%"
          />
          <StatTile
            kicker="Wahlprogramm-Treue"
            value={stats.promiseLoyaltyPct}
            suffix="%"
          />
          <StatTile
            kicker="Anwesenheit"
            value={attendancePct}
            suffix="%"
          />
          <StatTile
            kicker="Abweichungen"
            value={stats.dissents.length}
            suffix=""
          />
        </div>
      </section>

      {/* Tabs */}
      <section className="max-w-[1240px] mx-auto w-full px-5 sm:px-10 py-10 sm:py-14">
        <MdbProfileTabs
          tabs={[
            {
              id: "profil",
              label: "Profil",
              content: <MdbNarrativeTab mdbId={mdb.id} />,
            },
            {
              id: "abstimmungen",
              label: "Abstimmungen",
              content: (
                <div className="flex flex-col gap-4">
                  <span className="kicker">
                    Stimmverhalten · {dataset.theses.length} Abstimmungen
                  </span>
                  <VotesTable
                    theses={dataset.theses}
                    mdbVotes={mdb.votes}
                    party={mdb.party}
                  />
                </div>
              ),
            },
            {
              id: "reden",
              label: "Reden",
              content: (
                <div className="flex flex-col gap-4">
                  {speeches.length === 0 ? (
                    <p className="kicker text-[color:var(--color-ink-soft)] py-8">
                      Diese MdB ist im Korpus noch nicht eingebettet.
                    </p>
                  ) : (
                    <>
                      <span className="kicker">
                        Letzte {speeches.length} Reden im Plenum
                      </span>
                      <div className="flex flex-col">
                        {speeches.map((s) => (
                          <SpeechExpandable key={s.id} speech={s} />
                        ))}
                      </div>
                    </>
                  )}
                </div>
              ),
            },
            {
              id: "chat",
              label: "Chat",
              content: (
                <PersonaChat
                  mdbId={mdb.id}
                  mdbName={mdb.name}
                  mdbParty={mdb.party}
                />
              ),
            },
          ]}
        />
      </section>
    </div>
  );
}

function StatTile({
  kicker,
  value,
  suffix,
}: {
  kicker: string;
  value: number;
  suffix: string;
}) {
  return (
    <div className="flex flex-col gap-2 px-5 sm:px-8 py-7 sm:py-9">
      <span className="kicker">{kicker}</span>
      <span
        className="serif font-medium leading-none tabular-nums"
        style={{ fontSize: "clamp(1.75rem, 3.5vw, 2.75rem)" }}
      >
        <StatCounter value={value} suffix={suffix} duration={1.6} />
      </span>
    </div>
  );
}
