"use client";

import { Fragment, useEffect, useRef } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { MdbAvatar } from "./MdbAvatar";
import { ModeratorBubble } from "./ModeratorBubble";
import { CitationFootnote, type CitationPayload } from "./CitationFootnote";
import { PARTIES } from "@/lib/parties";
import type { FraktionKey } from "@/lib/types";

export interface DebateParticipant {
  id: number;
  name: string;
  party: FraktionKey;
  photoUrl?: string | null;
}

export type DebateEvent =
  | {
      type: "moderator";
      phase?: string;
      utterance: string;
      nextSpeakerId?: number;
    }
  | {
      type: "speaker";
      speakerId: number;
      content: string;
      citations?: Record<string, CitationPayload>;
      done?: boolean;
    };

interface Props {
  events: DebateEvent[];
  participants: DebateParticipant[];
}

const TOKEN_RE = /\[([SV]\d+)\]/g;

export function DebateStage({ events, participants }: Props) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const byId = new Map<number, DebateParticipant>();
  participants.forEach((p) => byId.set(p.id, p));

  useEffect(() => {
    if (reduce) return;
    ref.current?.scrollTo({
      top: ref.current.scrollHeight,
      behavior: "smooth",
    });
  }, [events, reduce]);

  return (
    <div
      ref={ref}
      className="flex flex-col gap-6 max-h-[70vh] overflow-y-auto pr-1"
    >
      {events.length === 0 && (
        <p className="kicker text-[color:var(--color-ink-soft)] py-12 text-center">
          Warte auf die erste Wortmeldung der Moderation…
        </p>
      )}

      {events.map((ev, i) => {
        if (ev.type === "moderator") {
          return (
            <motion.div
              key={`m-${i}`}
              initial={reduce ? { opacity: 0 } : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, ease: [0.2, 0.7, 0.2, 1] }}
            >
              <ModeratorBubble phase={ev.phase} utterance={ev.utterance} />
            </motion.div>
          );
        }
        const speaker = byId.get(ev.speakerId);
        if (!speaker) return null;
        const party = PARTIES[speaker.party];
        const side = participants.findIndex((p) => p.id === speaker.id) % 2;
        const alignRight = side === 1;

        return (
          <motion.div
            key={`s-${i}`}
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: [0.2, 0.7, 0.2, 1] }}
            className={`flex ${alignRight ? "justify-end" : "justify-start"}`}
          >
            <div
              className={`flex flex-col gap-2 max-w-[88%] md:max-w-[78%] ${alignRight ? "items-end" : "items-start"}`}
            >
              <div
                className={`flex items-center gap-3 ${alignRight ? "flex-row-reverse" : ""}`}
              >
                <MdbAvatar
                  photoUrl={speaker.photoUrl}
                  name={speaker.name}
                  party={speaker.party}
                  size={36}
                />
                <div
                  className={`flex flex-col ${alignRight ? "items-end" : "items-start"}`}
                >
                  <span className="serif text-[15px] font-medium leading-none">
                    {speaker.name}
                  </span>
                  <span
                    className="kicker text-[9px]"
                    style={{ color: party.color }}
                  >
                    {party.short}
                  </span>
                </div>
              </div>
              <div
                className={`w-full px-4 py-3 border rounded-sm bg-[color:var(--color-paper)] text-[15px] leading-relaxed serif`}
                style={{
                  borderColor: "var(--color-hairline)",
                  borderLeftWidth: alignRight ? 1 : 3,
                  borderRightWidth: alignRight ? 3 : 1,
                  borderLeftColor: alignRight
                    ? "var(--color-hairline)"
                    : party.color,
                  borderRightColor: alignRight
                    ? party.color
                    : "var(--color-hairline)",
                }}
              >
                <SpeakerContent
                  content={ev.content}
                  catalog={ev.citations ?? {}}
                />
                {!ev.done && (
                  <span
                    aria-hidden="true"
                    className="inline-block w-[2px] h-[1em] bg-[color:var(--color-ink)] ml-0.5 align-middle animate-pulse"
                  />
                )}
              </div>
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}

function SpeakerContent({
  content,
  catalog,
}: {
  content: string;
  catalog: Record<string, CitationPayload>;
}) {
  const nodes: React.ReactNode[] = [];
  const indexById = new Map<string, number>();
  let lastIdx = 0;
  let m: RegExpExecArray | null;
  TOKEN_RE.lastIndex = 0;
  while ((m = TOKEN_RE.exec(content)) !== null) {
    const id = m[1];
    if (m.index > lastIdx) nodes.push(content.slice(lastIdx, m.index));
    let idx = indexById.get(id);
    if (idx === undefined) {
      idx = indexById.size + 1;
      indexById.set(id, idx);
    }
    const payload = catalog[id];
    if (payload) {
      nodes.push(
        <CitationFootnote
          key={`${m.index}-${id}`}
          id={id}
          index={idx}
          payload={payload}
        />,
      );
    } else {
      nodes.push(
        <sup key={`${m.index}-${id}`} className="footnote-sup">
          [{idx}]
        </sup>,
      );
    }
    lastIdx = m.index + m[0].length;
  }
  if (lastIdx < content.length) nodes.push(content.slice(lastIdx));
  return (
    <>
      {nodes.map((n, i) => (
        <Fragment key={i}>{n}</Fragment>
      ))}
    </>
  );
}

export default DebateStage;
