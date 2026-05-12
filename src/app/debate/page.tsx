"use client";

import { useCallback, useMemo, useState } from "react";
import { DebateSetup } from "@/components/DebateSetup";
import {
  DebateStage,
  type DebateEvent,
  type DebateParticipant,
} from "@/components/DebateStage";
import { mdbDataset } from "@/data/mdbs";
import type { CitationPayload } from "@/components/CitationFootnote";
import type { FraktionKey } from "@/lib/types";

type Status = "idle" | "streaming" | "done" | "error";

interface SseFrame {
  event: string;
  data: unknown;
}

function parseFrame(raw: string): SseFrame | null {
  let event = "message";
  let dataStr = "";
  for (const line of raw.split("\n")) {
    if (line.startsWith("event: ")) event = line.slice(7).trim();
    else if (line.startsWith("data: ")) dataStr += line.slice(6);
  }
  if (!dataStr) return null;
  try {
    return { event, data: JSON.parse(dataStr) };
  } catch {
    return null;
  }
}

export default function DebatePage() {
  const [events, setEvents] = useState<DebateEvent[]>([]);
  const [participants, setParticipants] = useState<DebateParticipant[]>([]);
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState<string | null>(null);
  const [missingKey, setMissingKey] = useState(false);

  const handleFrame = useCallback(
    (frame: SseFrame) => {
      const data = frame.data as Record<string, unknown>;
      switch (frame.event) {
        case "session":
          // session id; not strictly needed for UI
          break;
        case "moderator": {
          setEvents((prev) => [
            ...prev,
            {
              type: "moderator",
              phase: (data.phase as string | undefined) ?? undefined,
              utterance:
                (data.utterance as string | undefined) ??
                (data.focus as string | undefined) ??
                "",
              nextSpeakerId:
                typeof data.nextSpeakerId === "number"
                  ? (data.nextSpeakerId as number)
                  : undefined,
            },
          ]);
          break;
        }
        case "turn-start": {
          const speakerId = data.speakerId as number;
          setEvents((prev) => [
            ...prev,
            {
              type: "speaker",
              speakerId,
              content: "",
              citations: {},
              done: false,
            },
          ]);
          break;
        }
        case "delta": {
          const speakerId = data.speakerId as number;
          const text = (data.text as string) ?? "";
          setEvents((prev) => {
            const next = [...prev];
            for (let i = next.length - 1; i >= 0; i--) {
              const ev = next[i];
              if (ev.type === "speaker" && ev.speakerId === speakerId && !ev.done) {
                next[i] = { ...ev, content: ev.content + text };
                return next;
              }
            }
            // No matching open speaker turn — create one.
            next.push({
              type: "speaker",
              speakerId,
              content: text,
              citations: {},
              done: false,
            });
            return next;
          });
          break;
        }
        case "turn-end": {
          const speakerId = data.speakerId as number;
          const citationsRaw = data.citations as
            | Record<string, CitationPayload>
            | CitationPayload[]
            | undefined;
          let citations: Record<string, CitationPayload> = {};
          if (Array.isArray(citationsRaw)) {
            citationsRaw.forEach((c, i) => {
              citations[`S${i + 1}`] = c;
            });
          } else if (citationsRaw && typeof citationsRaw === "object") {
            citations = citationsRaw;
          }
          setEvents((prev) => {
            const next = [...prev];
            for (let i = next.length - 1; i >= 0; i--) {
              const ev = next[i];
              if (ev.type === "speaker" && ev.speakerId === speakerId && !ev.done) {
                next[i] = { ...ev, citations, done: true };
                return next;
              }
            }
            return next;
          });
          break;
        }
        case "done":
          setStatus("done");
          break;
        case "error":
          setError(
            (data.message as string | undefined) ?? "Debatten-Fehler",
          );
          setStatus("error");
          break;
        default:
          break;
      }
    },
    [],
  );

  async function start({
    mdbIds,
    topic,
    maxTurns,
  }: {
    mdbIds: number[];
    topic: string;
    maxTurns: number;
  }) {
    setEvents([]);
    setError(null);
    setMissingKey(false);
    setStatus("streaming");
    const pickedParticipants: DebateParticipant[] = mdbIds
      .map((id) => mdbDataset.mdbs[id])
      .filter(Boolean)
      .map((m) => ({
        id: m.id,
        name: m.name,
        party: m.party as FraktionKey,
        photoUrl: m.photoUrl,
      }));
    setParticipants(pickedParticipants);

    try {
      const res = await fetch(`/api/debate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mdbIds, topic, maxTurns }),
      });
      if (res.status === 503) {
        setMissingKey(true);
        setStatus("error");
        return;
      }
      if (!res.ok || !res.body) {
        setError(`Server ${res.status}`);
        setStatus("error");
        return;
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const frames = buffer.split("\n\n");
        buffer = frames.pop() ?? "";
        for (const raw of frames) {
          const parsed = parseFrame(raw);
          if (parsed) handleFrame(parsed);
        }
      }
      setStatus((s) => (s === "error" ? s : "done"));
    } catch (e) {
      setError((e as Error).message);
      setStatus("error");
    }
  }

  const isEmpty = events.length === 0;
  const heading = useMemo(
    () =>
      participants.length > 0
        ? `${participants.map((p) => p.name).join(" · ")}`
        : "Wähle 2–4 MdBs und ein Thema, um die Debatte zu starten.",
    [participants],
  );

  return (
    <div className="max-w-[1240px] mx-auto w-full px-5 sm:px-10 py-12 sm:py-16 flex flex-col gap-10">
      <header className="flex flex-col gap-3 max-w-[60ch]">
        <span className="kicker">Diskussionsrunde</span>
        <h1 className="display-2">
          Lass die MdBs miteinander reden.
        </h1>
        <p className="lede">
          Wähle bis zu vier Abgeordnete, gib ein Thema vor — und sieh, wie sie
          sich gegenseitig zitieren. Moderiert, mit Quellen, ohne Schaum vor dem
          Mund.
        </p>
      </header>

      {missingKey && (
        <div
          className="mono text-[11px] leading-relaxed px-4 py-3 border"
          style={{
            borderColor:
              "color-mix(in oklab, var(--color-alarm) 50%, transparent)",
            background:
              "color-mix(in oklab, var(--color-alarm) 8%, transparent)",
          }}
        >
          Die Diskussionsfunktion ist derzeit nicht verfügbar. Bitte später erneut versuchen.
        </div>
      )}

      {error && !missingKey && (
        <div
          className="mono text-[11px] leading-relaxed px-4 py-3 border"
          style={{
            borderColor:
              "color-mix(in oklab, var(--color-alarm) 50%, transparent)",
            background:
              "color-mix(in oklab, var(--color-alarm) 8%, transparent)",
          }}
        >
          ! {error}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-[minmax(0,360px)_1fr] gap-10">
        <aside className="md:sticky md:top-20 self-start">
          <DebateSetup onStart={start} disabled={status === "streaming"} />
        </aside>

        <section className="flex flex-col gap-4">
          <header className="flex items-baseline justify-between gap-4 flex-wrap">
            <h2 className="serif text-2xl leading-tight">
              {participants.length > 0 ? "Bühne" : "Bereit"}
            </h2>
            <span className="kicker">
              {status === "streaming"
                ? "Diskussion läuft…"
                : status === "done"
                  ? "Beendet"
                  : status === "error"
                    ? "Fehler"
                    : "Wartet"}
            </span>
          </header>
          {participants.length > 0 && (
            <p className="serif text-[15px] text-[color:var(--color-ink-soft)] leading-snug">
              {heading}
            </p>
          )}
          {isEmpty && status === "idle" ? (
            <div className="border border-[color:var(--color-hairline)]/30 px-6 py-12 text-center">
              <p className="serif text-lg leading-relaxed max-w-[40ch] mx-auto">
                Wähle 2–4 MdBs und ein Thema, um die Debatte zu starten.
              </p>
            </div>
          ) : (
            <DebateStage events={events} participants={participants} />
          )}
        </section>
      </div>
    </div>
  );
}
