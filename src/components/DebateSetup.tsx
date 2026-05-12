"use client";

import { useMemo, useState } from "react";
import { mdbDataset } from "@/data/mdbs";
import { PARTIES } from "@/lib/parties";
import type { FraktionKey, MdbDetail } from "@/lib/types";
import { MdbAvatar } from "./MdbAvatar";

interface Props {
  onStart: (input: {
    mdbIds: number[];
    topic: string;
    maxTurns: number;
  }) => void;
  disabled?: boolean;
}

const TURN_OPTIONS = [4, 6, 8] as const;
const MAX_TOPIC = 200;

function normalize(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");
}

export function DebateSetup({ onStart, disabled }: Props) {
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState<MdbDetail[]>([]);
  const [topic, setTopic] = useState("");
  const [maxTurns, setMaxTurns] = useState<number>(6);
  const [focused, setFocused] = useState(false);

  const allMdbs = useMemo(
    () => Object.values(mdbDataset.mdbs) as MdbDetail[],
    [],
  );

  const suggestions = useMemo(() => {
    const q = normalize(query.trim());
    if (!q) return [];
    const pickedIds = new Set(picked.map((p) => p.id));
    return allMdbs
      .filter((m) => !pickedIds.has(m.id))
      .filter((m) => normalize(m.name).includes(q))
      .slice(0, 8);
  }, [allMdbs, query, picked]);

  function addMdb(m: MdbDetail) {
    if (picked.length >= 4) return;
    setPicked((p) => [...p, m]);
    setQuery("");
  }

  function removeMdb(id: number) {
    setPicked((p) => p.filter((m) => m.id !== id));
  }

  const partyCount = new Set(picked.map((p) => p.party)).size;
  const lowDiversity = picked.length >= 2 && partyCount < 2;
  const canStart =
    picked.length >= 2 && picked.length <= 4 && topic.trim().length > 0;

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!canStart || disabled) return;
    onStart({
      mdbIds: picked.map((p) => p.id),
      topic: topic.trim(),
      maxTurns,
    });
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-7">
      <section className="flex flex-col gap-3">
        <header className="flex items-baseline justify-between gap-3 flex-wrap">
          <h3 className="serif text-xl">Teilnehmer:innen</h3>
          <span className="kicker">
            {picked.length} / 4 · mindestens 2
          </span>
        </header>

        {picked.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {picked.map((m) => {
              const party = PARTIES[m.party as FraktionKey];
              return (
                <span
                  key={m.id}
                  className="inline-flex items-center gap-2 pl-1 pr-2 py-1 border border-[color:var(--color-hairline)]/30 rounded-full bg-[color:var(--color-paper-2)]"
                >
                  <MdbAvatar
                    photoUrl={m.photoUrl}
                    name={m.name}
                    party={m.party as FraktionKey}
                    size={26}
                  />
                  <span className="text-[13px] serif">{m.name}</span>
                  <span className="kicker text-[9px]">{party.short}</span>
                  <button
                    type="button"
                    onClick={() => removeMdb(m.id)}
                    aria-label={`${m.name} entfernen`}
                    className="mono text-[12px] px-1 hover:text-[color:var(--color-alarm)]"
                  >
                    ×
                  </button>
                </span>
              );
            })}
          </div>
        )}

        <div className="relative">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => setFocused(true)}
            onBlur={() => setTimeout(() => setFocused(false), 150)}
            placeholder="MdB suchen (z. B. Merz, Bas, Weidel…)"
            disabled={picked.length >= 4}
            className="w-full mono text-[15px] bg-transparent border-b-2 border-[color:var(--color-hairline)] focus:border-[color:var(--color-alarm)] outline-none px-1 py-2"
          />
          {focused && suggestions.length > 0 && (
            <ul className="absolute left-0 right-0 top-full mt-1 z-20 bg-[color:var(--color-paper)] border border-[color:var(--color-hairline)]/30 shadow-[var(--shadow-paper)] max-h-80 overflow-y-auto">
              {suggestions.map((m) => {
                const party = PARTIES[m.party as FraktionKey];
                return (
                  <li key={m.id}>
                    <button
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => addMdb(m)}
                      className="w-full flex items-center gap-3 px-3 py-2 text-left hover:bg-[color:var(--color-paper-2)]"
                    >
                      <MdbAvatar
                        photoUrl={m.photoUrl}
                        name={m.name}
                        party={m.party as FraktionKey}
                        size={28}
                      />
                      <span className="flex flex-col min-w-0">
                        <span className="serif text-[14px] leading-tight truncate">
                          {m.name}
                        </span>
                        <span className="kicker text-[9px]">
                          {party.short}
                          {m.bundesland ? ` · ${m.bundesland}` : ""}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {lowDiversity && (
          <p className="kicker text-[10px] text-[color:var(--color-alarm)]">
            Hinweis: Alle Teilnehmer:innen aus derselben Fraktion — eine
            Diskussion lebt von gegensätzlichen Positionen.
          </p>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <header className="flex items-baseline justify-between gap-3 flex-wrap">
          <h3 className="serif text-xl">Thema</h3>
          <span className="kicker tabular-nums">
            {topic.length} / {MAX_TOPIC}
          </span>
        </header>
        <textarea
          value={topic}
          onChange={(e) => setTopic(e.target.value.slice(0, MAX_TOPIC))}
          rows={2}
          placeholder="z. B. Sollte das Bürgergeld gekürzt werden, um Arbeitsanreize zu erhöhen?"
          className="w-full px-4 py-3 border bg-transparent text-[16px] leading-snug serif resize-none focus:outline-none focus:border-[color:var(--color-alarm)]"
          style={{ borderColor: "var(--color-hairline)" }}
        />
      </section>

      <section className="flex flex-col gap-3">
        <h3 className="serif text-xl">Runden</h3>
        <div className="inline-flex border border-[color:var(--color-hairline)]/40 rounded-sm overflow-hidden w-fit">
          {TURN_OPTIONS.map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setMaxTurns(n)}
              aria-pressed={maxTurns === n}
              className={`mono text-[12px] uppercase tracking-wider px-5 py-2 transition-colors ${
                maxTurns === n
                  ? "bg-[color:var(--color-ink)] text-[color:var(--color-paper)]"
                  : "hover:bg-[color:var(--color-paper-2)]"
              }`}
            >
              {n} Beiträge
            </button>
          ))}
        </div>
      </section>

      <button
        type="submit"
        disabled={!canStart || disabled}
        className="self-start mono text-[12px] uppercase tracking-wider px-6 py-3 border border-[color:var(--color-ink)] bg-[color:var(--color-ink)] text-[color:var(--color-paper)] disabled:opacity-30 disabled:cursor-not-allowed hover:bg-[color:var(--color-alarm)] hover:border-[color:var(--color-alarm)] transition-colors"
      >
        Diskussion starten ↗
      </button>
    </form>
  );
}

export default DebateSetup;
