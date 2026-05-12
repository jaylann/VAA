"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import type { MdbDetail, Thesis } from "@/lib/types";
import { PARTIES } from "@/lib/parties";
import { divergesFromFraction, mdbMatchesPromise } from "@/lib/transparency";
import { MdbAvatar } from "./MdbAvatar";

type Props = {
  mdb: MdbDetail;
  role: "Direkt" | "Liste";
  theses: Thesis[];
};

interface CardStats {
  loyaltyPct: number | null;
  promisePct: number | null;
  dissents: number;
  topDissent: Thesis | null;
}

function computeCardStats(mdb: MdbDetail, theses: Thesis[]): CardStats {
  let loyalDen = 0;
  let loyalNum = 0;
  let promDen = 0;
  let promNum = 0;
  let dissents = 0;
  let topDissent: Thesis | null = null;
  for (const t of theses) {
    const vote = mdb.votes[t.pollId];
    const fraction = t.fractions[mdb.party];
    if (!vote || !fraction) continue;
    if (
      vote !== "no_show" &&
      vote !== "abstain" &&
      fraction.position !== "split"
    ) {
      loyalDen += 1;
      if (vote === fraction.position) loyalNum += 1;
    }
    const matches = mdbMatchesPromise(vote, fraction);
    if (matches !== null) {
      promDen += 1;
      if (matches) promNum += 1;
    }
    if (divergesFromFraction(vote, fraction)) {
      dissents += 1;
      if (!topDissent || fraction.broken) topDissent = t;
    }
  }
  return {
    loyaltyPct: loyalDen ? Math.round((loyalNum / loyalDen) * 100) : null,
    promisePct: promDen ? Math.round((promNum / promDen) * 100) : null,
    dissents,
    topDissent,
  };
}

export function MdbCard({ mdb, role, theses }: Props) {
  const reduce = useReducedMotion();
  const [hover, setHover] = useState(false);
  const party = PARTIES[mdb.party];
  const stats = useMemo(() => computeCardStats(mdb, theses), [mdb, theses]);

  return (
    <motion.article
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onFocus={() => setHover(true)}
      onBlur={() => setHover(false)}
      initial={reduce ? { opacity: 0 } : { opacity: 0, y: 10 }}
      animate={reduce ? { opacity: 1 } : { opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.2, 0.7, 0.2, 1] }}
      whileHover={reduce ? undefined : { y: -2 }}
      className="group relative border border-[color:var(--color-hairline)]/30 bg-[color:var(--color-paper-2)]/40 hover:bg-[color:var(--color-paper-2)]/70 transition-colors"
      style={{ boxShadow: hover ? "var(--shadow-paper)" : undefined }}
    >
      <span
        aria-hidden="true"
        className="absolute left-0 top-3 bottom-3 w-1 rounded-r-sm"
        style={{ background: party.color }}
      />

      <div className="flex items-center gap-5 px-6 py-5">
        <MdbAvatar
          photoUrl={mdb.photoUrl}
          name={mdb.name}
          party={mdb.party}
          size={56}
        />

        <div className="flex-1 flex flex-col gap-1 min-w-0">
          <Link
            href={`/mdb/${mdb.id}`}
            className="serif font-medium text-[22px] leading-tight hover:text-[color:var(--color-alarm)] transition-colors truncate"
          >
            {mdb.name}
          </Link>
          <span className="kicker text-[color:var(--color-ink-soft)] truncate">
            {role}-Mandat · {party.short}
            {mdb.bundesland ? ` · ${mdb.bundesland}` : ""}
          </span>

          <div className="mono text-[12px] tabular-nums text-[color:var(--color-ink-soft)] mt-2 flex flex-wrap gap-x-3 gap-y-1">
            {stats.loyaltyPct !== null && (
              <span>
                Loyalität{" "}
                <strong className="text-[color:var(--color-ink)]">
                  {stats.loyaltyPct}%
                </strong>
              </span>
            )}
            {stats.promisePct !== null && (
              <>
                <span aria-hidden="true">·</span>
                <span>
                  Versprechen{" "}
                  <strong className="text-[color:var(--color-ink)]">
                    {stats.promisePct}%
                  </strong>
                </span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span
              className={
                stats.dissents > 0
                  ? "text-[color:var(--color-alarm)]"
                  : undefined
              }
            >
              <strong>{stats.dissents}</strong> Abweichung
              {stats.dissents === 1 ? "" : "en"}
            </span>
          </div>
        </div>

        <Link
          href={`/mdb/${mdb.id}`}
          aria-label={`Profil von ${mdb.name}`}
          className="kicker text-[10px] underline decoration-[color:var(--color-hairline)]/40 underline-offset-4 hover:decoration-[color:var(--color-alarm)] whitespace-nowrap"
        >
          Profil ↗
        </Link>
      </div>

      <AnimatePresence initial={false}>
        {hover && stats.topDissent && (
          <motion.div
            key="dissent"
            initial={reduce ? { opacity: 0 } : { opacity: 0, height: 0 }}
            animate={
              reduce ? { opacity: 1 } : { opacity: 1, height: "auto" }
            }
            exit={reduce ? { opacity: 0 } : { opacity: 0, height: 0 }}
            transition={{ duration: 0.25, ease: [0.2, 0.7, 0.2, 1] }}
            className="overflow-hidden border-t border-[color:var(--color-hairline)]/20"
          >
            <div className="px-6 py-3 flex flex-col gap-1">
              <span
                className="kicker text-[10px]"
                style={{ color: "var(--color-alarm)" }}
              >
                Top-Abweichung · {stats.topDissent.topic}
              </span>
              <span className="serif italic text-[14px] leading-snug">
                {stats.topDissent.thesis}
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.article>
  );
}
