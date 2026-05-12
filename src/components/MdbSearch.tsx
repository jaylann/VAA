"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type { FraktionKey } from "@/lib/types";
import { PARTIES, PARTY_ORDER } from "@/lib/parties";

export interface MdbRow {
  id: number;
  name: string;
  party: FraktionKey;
  bundesland: string;
  wahlkreisNr: number | null;
  partyLoyaltyPct: number;
  dissents: number;
}

type Props = {
  rows: MdbRow[];
  bundeslaender: string[];
};

const PAGE_SIZE = 30;

function normalize(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");
}

export function MdbSearch({ rows, bundeslaender }: Props) {
  const [query, setQuery] = useState("");
  const [party, setParty] = useState<FraktionKey | "">("");
  const [bundesland, setBundesland] = useState<string>("");
  const [visible, setVisible] = useState(PAGE_SIZE);

  const filtered = useMemo(() => {
    const q = normalize(query.trim());
    return rows.filter((r) => {
      if (party && r.party !== party) return false;
      if (bundesland && r.bundesland !== bundesland) return false;
      if (q && !normalize(r.name).includes(q)) return false;
      return true;
    });
  }, [rows, query, party, bundesland]);

  const shown = filtered.slice(0, visible);

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_auto] gap-4 items-end border-b border-[color:var(--color-hairline)]/30 pb-6">
        <label className="flex flex-col gap-1">
          <span className="kicker">Name</span>
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setVisible(PAGE_SIZE);
            }}
            placeholder="z.B. Merz, Bas, Weidel…"
            className="mono text-lg bg-transparent border-b-2 border-[color:var(--color-hairline)] focus:border-[color:var(--color-alarm)] outline-none px-1 py-1"
          />
        </label>
        <label className="flex flex-col gap-1 min-w-[140px]">
          <span className="kicker">Fraktion</span>
          <select
            value={party}
            onChange={(e) => {
              setParty(e.target.value as FraktionKey | "");
              setVisible(PAGE_SIZE);
            }}
            className="mono text-sm bg-transparent border-b-2 border-[color:var(--color-hairline)] focus:border-[color:var(--color-alarm)] outline-none px-1 py-2"
          >
            <option value="">Alle</option>
            {PARTY_ORDER.map((p) => (
              <option key={p} value={p}>
                {PARTIES[p].short}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 min-w-[160px]">
          <span className="kicker">Bundesland</span>
          <select
            value={bundesland}
            onChange={(e) => {
              setBundesland(e.target.value);
              setVisible(PAGE_SIZE);
            }}
            className="mono text-sm bg-transparent border-b-2 border-[color:var(--color-hairline)] focus:border-[color:var(--color-alarm)] outline-none px-1 py-2"
          >
            <option value="">Alle</option>
            {bundeslaender.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="kicker text-[color:var(--color-ink-soft)]">
        {filtered.length} Treffer · zeige {shown.length}
      </div>

      <ul className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-px bg-[color:var(--color-hairline)]/30">
        {shown.map((r) => {
          const meta = PARTIES[r.party];
          return (
            <li key={r.id} className="bg-[color:var(--color-paper-2)]/30">
              <Link
                href={`/mdb/${r.id}`}
                className="grid grid-cols-[6px_1fr_auto] gap-4 items-center px-4 py-4 hover:bg-[color:var(--color-paper-2)]/80 transition-colors h-full"
              >
                <span
                  aria-hidden="true"
                  className="block w-1.5 self-stretch min-h-[44px]"
                  style={{ background: meta.color }}
                />
                <div className="flex flex-col gap-0.5 min-w-0">
                  <span className="serif text-base leading-tight truncate">
                    {r.name}
                  </span>
                  <span className="kicker text-[10px] text-[color:var(--color-ink-soft)]">
                    {meta.short}
                    {r.bundesland ? ` · ${r.bundesland}` : ""}
                    {r.wahlkreisNr ? ` · WK ${r.wahlkreisNr}` : ""}
                  </span>
                </div>
                <div className="flex flex-col items-end gap-0.5 mono text-[10px] tabular-nums">
                  <span>
                    {r.partyLoyaltyPct}
                    <span className="text-[color:var(--color-ink-soft)]">%</span>
                  </span>
                  {r.dissents > 0 && (
                    <span className="text-[color:var(--color-alarm)]">
                      {r.dissents} Abweich.
                    </span>
                  )}
                </div>
              </Link>
            </li>
          );
        })}
      </ul>

      {visible < filtered.length && (
        <button
          type="button"
          onClick={() => setVisible((v) => v + PAGE_SIZE)}
          className="kicker border border-[color:var(--color-hairline)] px-4 py-3 hover:bg-[color:var(--color-ink)] hover:text-[color:var(--color-paper)] transition-colors duration-200 self-center"
        >
          Mehr laden · +{Math.min(PAGE_SIZE, filtered.length - visible)}
        </button>
      )}
    </div>
  );
}
