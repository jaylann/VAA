"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import type { FraktionKey, Thesis } from "@/lib/types";
import { PARTIES } from "@/lib/parties";
import { StatCounter } from "./StatCounter";

type Props = {
  fraktionKey: FraktionKey;
  theses: Thesis[];
};

const positionLabel = {
  yes: "Ja",
  no: "Nein",
  split: "Uneinig",
} as const;

export function PromiseReveal({ fraktionKey, theses }: Props) {
  const reduce = useReducedMotion();
  const party = PARTIES[fraktionKey];

  return (
    <div className="pt-2">
      <div className="kicker mb-6 flex items-center gap-3 flex-wrap">
        <span
          aria-hidden="true"
          className="inline-block w-3 h-3"
          style={{ background: party.color }}
        />
        Wahlversprechen vs. Stimmverhalten · {party.long}
        <Link
          href={`/party/${fraktionKey}`}
          className="ml-auto underline decoration-[color:var(--color-hairline)]/40 underline-offset-4 hover:decoration-[color:var(--color-alarm)] hover:text-[color:var(--color-alarm)]"
        >
          Fraktions-Dashboard ↗
        </Link>
      </div>

      <ol className="flex flex-col gap-px">
        {theses.map((t, idx) => {
          const f = t.fractions[fraktionKey];
          if (!f) return null;
          const stagger = reduce ? 0 : idx * 0.12;

          return (
            <motion.li
              key={t.id}
              initial={reduce ? { opacity: 0 } : { opacity: 0, y: 8 }}
              animate={reduce ? { opacity: 1 } : { opacity: 1, y: 0 }}
              transition={{
                delay: stagger,
                duration: 0.45,
                ease: [0.2, 0.7, 0.2, 1],
              }}
              className="relative bg-[color:var(--color-paper-2)]/40 border border-[color:var(--color-hairline)]/15 px-5 py-6 sm:px-8 sm:py-8 grid grid-cols-1 md:grid-cols-[1.1fr_auto_0.9fr] gap-6 md:gap-10 items-start"
            >
              {/* WAHLBRUCH stamp — drops in with wobble when broken */}
              {f.broken && (
                <motion.div
                  initial={
                    reduce
                      ? { opacity: 0 }
                      : { opacity: 0, y: -20, rotate: -14, scale: 1.4 }
                  }
                  animate={
                    reduce
                      ? { opacity: 1 }
                      : { opacity: 1, y: 0, rotate: -8, scale: 1 }
                  }
                  transition={{
                    delay: stagger + 0.75,
                    duration: 0.55,
                    ease: [0.34, 1.56, 0.64, 1],
                  }}
                  className="absolute top-3 right-3 sm:top-5 sm:right-5 pointer-events-none select-none z-10"
                  aria-hidden="true"
                >
                  <div
                    className="border-[3px] px-3 py-1 serif italic text-base sm:text-lg font-bold tracking-[0.04em]"
                    style={{
                      color: "var(--color-alarm)",
                      borderColor: "var(--color-alarm)",
                      boxShadow: "0 0 0 1px rgba(200,32,15,0.08)",
                    }}
                  >
                    Wahlbruch
                  </div>
                </motion.div>
              )}

              {/* LEFT: the promise */}
              <div className="flex flex-col gap-3 min-w-0">
                <span className="kicker">
                  These {String(idx + 1).padStart(2, "0")} · {t.topic}
                </span>
                <motion.blockquote
                  initial={reduce ? { opacity: 0 } : { opacity: 0, x: -12 }}
                  animate={reduce ? { opacity: 1 } : { opacity: 1, x: 0 }}
                  transition={{
                    delay: stagger + 0.1,
                    duration: 0.55,
                    ease: [0.2, 0.7, 0.2, 1],
                  }}
                  className="serif italic leading-snug text-[color:var(--color-ink)]"
                  style={{ fontSize: "clamp(1.05rem, 1.7vw, 1.35rem)" }}
                >
                  {f.platformQuote ? (
                    <>
                      <span
                        className="text-[color:var(--color-alarm)] not-italic align-top mr-1"
                        style={{ fontSize: "1.4em", lineHeight: 0.7 }}
                      >
                        “
                      </span>
                      {f.platformQuote}
                      <span
                        className="text-[color:var(--color-alarm)] not-italic align-bottom ml-1"
                        style={{ fontSize: "1.4em", lineHeight: 0.7 }}
                      >
                        ”
                      </span>
                    </>
                  ) : (
                    <span className="text-[color:var(--color-ink-soft)] not-italic">
                      Keine Positionierung im Wahlprogramm 2025.
                    </span>
                  )}
                </motion.blockquote>
                {f.platformSource && (
                  <span className="kicker text-[10px]">{f.platformSource}</span>
                )}
              </div>

              {/* CENTER: the arrow */}
              <div className="hidden md:flex flex-col items-center justify-center pt-6">
                <motion.div
                  initial={reduce ? { opacity: 0 } : { opacity: 0, scaleX: 0 }}
                  animate={reduce ? { opacity: 1 } : { opacity: 1, scaleX: 1 }}
                  transition={{ delay: stagger + 0.35, duration: 0.4 }}
                  className="w-12 h-px origin-left"
                  style={{
                    background: f.broken
                      ? "var(--color-alarm)"
                      : "var(--color-hairline)",
                  }}
                />
                <motion.div
                  initial={reduce ? { opacity: 0 } : { opacity: 0, x: -4 }}
                  animate={reduce ? { opacity: 1 } : { opacity: 1, x: 0 }}
                  transition={{ delay: stagger + 0.55, duration: 0.3 }}
                  className="mono text-xs mt-2"
                  style={{
                    color: f.broken
                      ? "var(--color-alarm)"
                      : "var(--color-ink-soft)",
                  }}
                >
                  →
                </motion.div>
              </div>

              {/* RIGHT: the vote */}
              <motion.div
                initial={reduce ? { opacity: 0 } : { opacity: 0, x: 12 }}
                animate={reduce ? { opacity: 1 } : { opacity: 1, x: 0 }}
                transition={{
                  delay: stagger + 0.25,
                  duration: 0.5,
                  ease: [0.2, 0.7, 0.2, 1],
                }}
                className="flex flex-col gap-3 min-w-0"
              >
                <span className="kicker">
                  Abstimmung · {t.pollDate}
                </span>
                <div className="flex items-center gap-3">
                  <span
                    className="inline-flex items-center px-2.5 py-1 border serif text-sm sm:text-base font-semibold"
                    style={
                      f.position === "yes"
                        ? {
                            background: "var(--color-ink)",
                            color: "var(--color-paper)",
                            borderColor: "var(--color-ink)",
                          }
                        : f.position === "no"
                          ? {
                              background: "var(--color-paper)",
                              color: "var(--color-ink)",
                              borderColor: "var(--color-ink)",
                            }
                          : {
                              background: "transparent",
                              color: "var(--color-ink-soft)",
                              borderColor: "var(--color-ink-soft)",
                              borderStyle: "dashed",
                            }
                    }
                  >
                    Fraktion: {positionLabel[f.position]}
                  </span>
                </div>

                {/* Vote tally bar */}
                <div className="flex flex-col gap-2">
                  <TallyBar
                    yes={f.tally.yes}
                    no={f.tally.no}
                    abstain={f.tally.abstain}
                    noShow={f.tally.no_show}
                    delay={stagger + 0.4}
                    reduce={!!reduce}
                  />
                  <div className="mono text-[11px] flex gap-x-4 gap-y-1 flex-wrap text-[color:var(--color-ink-soft)]">
                    <span>
                      Ja{" "}
                      <strong className="text-[color:var(--color-ink)]">
                        <StatCounter value={f.tally.yes} duration={0.9} />
                      </strong>
                    </span>
                    <span>
                      Nein{" "}
                      <strong className="text-[color:var(--color-ink)]">
                        <StatCounter value={f.tally.no} duration={0.9} />
                      </strong>
                    </span>
                    <span>
                      Enth.{" "}
                      <strong className="text-[color:var(--color-ink)]">
                        <StatCounter value={f.tally.abstain} duration={0.9} />
                      </strong>
                    </span>
                    <span>
                      Abw.{" "}
                      <strong className="text-[color:var(--color-ink)]">
                        <StatCounter value={f.tally.no_show} duration={0.9} />
                      </strong>
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-4 flex-wrap">
                  <a
                    href={t.pollUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="kicker text-[10px] underline decoration-[color:var(--color-hairline)]/40 underline-offset-4 hover:decoration-[color:var(--color-alarm)] w-fit"
                  >
                    Quelle · abgeordnetenwatch.de ↗
                  </a>
                  {f.broken && (
                    <a
                      href="#plz-lookup"
                      className="kicker text-[10px] underline decoration-[color:var(--color-alarm)]/60 underline-offset-4 hover:decoration-[color:var(--color-alarm)] text-[color:var(--color-alarm)] w-fit"
                    >
                      Brief an meinen MdB schreiben ↓
                    </a>
                  )}
                </div>
              </motion.div>
            </motion.li>
          );
        })}
      </ol>

      <p className="kicker text-[10px] mt-6 text-[color:var(--color-ink-soft)]/80 max-w-prose">
        Wahlversprechen sind Kurzzitate bzw. Zusammenfassungen der jeweiligen
        Wahlprogramme 2025 (§51 UrhG, Zitatrecht). Abstimmungsdaten:
        abgeordnetenwatch.de · CC0.
      </p>
    </div>
  );
}

function TallyBar({
  yes,
  no,
  abstain,
  noShow,
  delay,
  reduce,
}: {
  yes: number;
  no: number;
  abstain: number;
  noShow: number;
  delay: number;
  reduce: boolean;
}) {
  const total = yes + no + abstain + noShow || 1;
  // Reserve oxblood red exclusively for the WAHLBRUCH stamp — the demo's hero moment.
  const segments = [
    { v: yes, color: "var(--color-ink)" },
    { v: no, color: "var(--color-ink-soft)" },
    { v: abstain, color: "rgba(74,69,62,0.55)" },
    { v: noShow, color: "rgba(74,69,62,0.22)" },
  ];

  return (
    <div className="flex h-2 w-full overflow-hidden border border-[color:var(--color-hairline)]/30">
      {segments.map((s, i) => {
        const pct = (s.v / total) * 100;
        return (
          <motion.div
            key={i}
            initial={reduce ? { width: `${pct}%` } : { width: 0 }}
            animate={{ width: `${pct}%` }}
            transition={{
              delay: delay + i * 0.04,
              duration: 0.6,
              ease: [0.2, 0.7, 0.2, 1],
            }}
            style={{ background: s.color }}
          />
        );
      })}
    </div>
  );
}
