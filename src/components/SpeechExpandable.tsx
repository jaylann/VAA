"use client";

import { useState } from "react";

export interface SpeechItem {
  id: string;
  agendaTitle: string | null;
  rawText: string;
  date: string | null;
  pdfUrl: string | null;
}

function formatDate(iso: string | null): string {
  if (!iso) return "Datum unbekannt";
  return new Date(iso).toLocaleDateString("de-DE", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function SpeechExpandable({ speech }: { speech: SpeechItem }) {
  const [open, setOpen] = useState(false);
  const preview =
    speech.rawText.length > 200
      ? speech.rawText.slice(0, 200).trimEnd() + "…"
      : speech.rawText;

  return (
    <article className="border-t border-[color:var(--color-hairline)]/20 py-5">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="w-full text-left flex flex-col gap-2 group"
      >
        <div className="flex items-baseline gap-3 flex-wrap">
          <span className="mono text-[11px] tabular-nums text-[color:var(--color-ink-soft)]">
            {formatDate(speech.date)}
          </span>
          {speech.agendaTitle && (
            <span className="kicker text-[10px] truncate max-w-[60ch]">
              {speech.agendaTitle}
            </span>
          )}
          <span
            aria-hidden="true"
            className="ml-auto mono text-[11px] opacity-60 group-hover:text-[color:var(--color-alarm)] group-hover:opacity-100"
          >
            {open ? "−" : "+"}
          </span>
        </div>
        {!open && (
          <p className="serif text-[15px] leading-snug text-[color:var(--color-ink)]">
            {preview}
          </p>
        )}
      </button>
      {open && (
        <div className="mt-4 flex flex-col gap-3">
          <p className="serif text-[16px] leading-relaxed text-[color:var(--color-ink)] whitespace-pre-wrap">
            {speech.rawText}
          </p>
          {speech.pdfUrl && (
            <a
              href={speech.pdfUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mono text-[11px] uppercase tracking-wider underline decoration-[color:var(--color-hairline)]/40 underline-offset-4 hover:decoration-[color:var(--color-alarm)] self-start"
            >
              Protokoll ↗
            </a>
          )}
        </div>
      )}
    </article>
  );
}

export default SpeechExpandable;
