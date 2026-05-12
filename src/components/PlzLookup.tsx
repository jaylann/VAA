"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { Thesis } from "@/lib/types";
import { mdbDataset } from "@/data/mdbs";
import { MdbCard } from "./MdbCard";

type Props = {
  theses: Thesis[];
};

export function PlzLookup({ theses }: Props) {
  const [plz, setPlz] = useState("");
  const [chosenWk, setChosenWk] = useState<number | null>(null);

  const candidates = useMemo<number[]>(() => {
    if (plz.length !== 5) return [];
    return mdbDataset.plzToWk[plz] ?? [];
  }, [plz]);

  const activeWk =
    chosenWk != null
      ? chosenWk
      : candidates.length === 1
        ? candidates[0]
        : null;

  const wahlkreis = activeWk != null ? mdbDataset.wahlkreise[activeWk] : null;
  const direkt = wahlkreis?.direktMdbId
    ? mdbDataset.mdbs[wahlkreis.direktMdbId]
    : null;
  const listen = wahlkreis
    ? wahlkreis.listenMdbIds
        .map((id) => mdbDataset.mdbs[id])
        .filter(Boolean)
    : [];

  return (
    <section
      id="plz-lookup"
      className="flex flex-col gap-6 border-t border-[color:var(--color-hairline)]/30 pt-10 scroll-mt-20"
    >
      <div className="flex flex-col gap-2">
        <span className="kicker">Ihr Wahlkreis</span>
        <h3
          className="serif font-medium leading-tight"
          style={{ fontSize: "clamp(1.5rem, 3.5vw, 2.5rem)" }}
        >
          Wie hat <em className="italic">Ihr</em> MdB abgestimmt?
        </h3>
        <p className="text-sm text-[color:var(--color-ink-soft)] max-w-prose">
          Postleitzahl eingeben — wir zeigen Ihre Direktabgeordneten sowie
          weitere MdB Ihres Bundeslandes und ihre Stimmen zu den{" "}
          {theses.length} Abstimmungen.
        </p>
      </div>

      <div className="flex items-center gap-3 flex-wrap">
        <label className="kicker text-[color:var(--color-ink-soft)]" htmlFor="plz">
          PLZ
        </label>
        <input
          id="plz"
          inputMode="numeric"
          maxLength={5}
          autoComplete="postal-code"
          value={plz}
          onChange={(e) => {
            const v = e.target.value.replace(/\D/g, "").slice(0, 5);
            setPlz(v);
            setChosenWk(null);
          }}
          placeholder="z.B. 10115"
          className="mono text-lg tracking-[0.2em] bg-transparent border-b-2 border-[color:var(--color-hairline)] focus:border-[color:var(--color-alarm)] outline-none px-1 py-1 w-32 tabular-nums"
        />
        {plz.length === 5 && candidates.length === 0 && (
          <span className="kicker text-[color:var(--color-alarm)]">
            Keine Zuordnung für diese PLZ gefunden
          </span>
        )}
      </div>

      {candidates.length > 1 && chosenWk == null && (
        <div className="flex flex-col gap-2">
          <span className="kicker">Mehrere Wahlkreise — bitte wählen</span>
          <div className="flex flex-wrap gap-2">
            {candidates.map((wk) => (
              <button
                key={wk}
                type="button"
                onClick={() => setChosenWk(wk)}
                className="kicker border border-[color:var(--color-hairline)] px-3 py-2 hover:bg-[color:var(--color-ink)] hover:text-[color:var(--color-paper)] transition-colors duration-150"
              >
                {mdbDataset.wahlkreise[wk]?.name ?? `WK ${wk}`}
              </button>
            ))}
          </div>
        </div>
      )}

      <AnimatePresence mode="wait">
        {wahlkreis && (
          <motion.div
            key={wahlkreis.nr}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3, ease: [0.2, 0.7, 0.2, 1] }}
            className="flex flex-col gap-5"
          >
            <div className="kicker flex items-center gap-2 flex-wrap">
              <span className="text-[color:var(--color-alarm)]">
                Wahlkreis {wahlkreis.nr}
              </span>
              <span>·</span>
              <span>{wahlkreis.name}</span>
              <span>·</span>
              <span className="text-[color:var(--color-ink-soft)]">
                {wahlkreis.bundesland}
              </span>
            </div>

            {direkt && (
              <MdbCard mdb={direkt} role="Direkt" theses={theses} />
            )}
            {listen.map((m) => (
              <MdbCard key={m.id} mdb={m} role="Liste" theses={theses} />
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
