"use client";

import { useState } from "react";
import { SpeechCard } from "./SpeechCard";
import type { Citation } from "@/lib/types";

export interface VoteCitationPayload {
  pollLabel: string;
  pollDate?: string;
  pollUrl?: string;
  position?: string;
  thesis?: string;
}

export type CitationPayload = Citation | VoteCitationPayload;

interface Props {
  id: string;
  index: number;
  payload: CitationPayload;
  children?: React.ReactNode;
}

function isSpeech(p: CitationPayload): p is Citation {
  return (p as Citation).excerpt !== undefined;
}

export function CitationFootnote({ id, index, payload, children }: Props) {
  const [open, setOpen] = useState(false);

  return (
    <span className="relative inline-block group">
      <button
        type="button"
        id={`fn-${id}`}
        aria-label={`Beleg ${index} anzeigen`}
        onClick={(e) => {
          e.preventDefault();
          setOpen((o) => !o);
        }}
        onBlur={() => setOpen(false)}
        className="footnote-sup"
      >
        [{index}]
      </button>
      <span
        role="tooltip"
        className={`absolute left-1/2 -translate-x-1/2 z-30 w-[min(22rem,80vw)] mt-1 origin-top
          bg-[color:var(--color-paper)] border border-[color:var(--color-hairline)]/40
          shadow-[var(--shadow-paper)] p-0 transition
          ${open ? "opacity-100 visible scale-100" : "opacity-0 invisible scale-95 pointer-events-none"}
          group-hover:opacity-100 group-hover:visible group-hover:scale-100`}
        style={{ top: "100%" }}
      >
        {isSpeech(payload) ? (
          <SpeechCard citation={payload} index={index} />
        ) : (
          <div className="px-4 py-3 text-[13px] leading-relaxed">
            <div className="kicker mb-1">
              [{index}] Abstimmung{payload.pollDate ? ` · ${payload.pollDate}` : ""}
            </div>
            <div className="serif text-[15px] leading-snug">
              {payload.pollLabel}
            </div>
            {payload.thesis && (
              <p className="mt-2 opacity-80">{payload.thesis}</p>
            )}
            {payload.position && (
              <div className="mono text-[11px] mt-2">
                Stimme: <strong>{payload.position}</strong>
              </div>
            )}
            {payload.pollUrl && (
              <a
                href={payload.pollUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mono text-[11px] mt-2 inline-block underline decoration-[color:var(--color-hairline)]/40 underline-offset-4 hover:decoration-[color:var(--color-alarm)]"
              >
                Quelle ↗
              </a>
            )}
          </div>
        )}
        {children}
      </span>
    </span>
  );
}

export default CitationFootnote;
