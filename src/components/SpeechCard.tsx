import type { Citation } from "@/lib/types";

export function SpeechCard({
  citation,
  index,
}: {
  citation: Citation;
  index: number;
}) {
  const date = citation.date
    ? new Date(citation.date).toLocaleDateString("de-DE", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "Datum unbekannt";
  return (
    <article
      id={`cite-${index}`}
      className="border px-4 py-3 text-[13px] leading-relaxed"
      style={{ borderColor: "var(--color-hairline)" }}
    >
      <header className="flex items-baseline gap-3 mb-2">
        <span className="mono text-[11px] opacity-60">[{index}]</span>
        <span className="mono text-[11px]">{date}</span>
        {citation.agendaTitle && (
          <span className="mono text-[11px] opacity-70 truncate">
            {citation.agendaTitle}
          </span>
        )}
        {citation.pdfUrl && (
          <a
            href={citation.pdfUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mono text-[11px] ml-auto hover:text-[color:var(--color-alarm)]"
          >
            Protokoll ↗
          </a>
        )}
      </header>
      <p className="opacity-90">{citation.excerpt}</p>
    </article>
  );
}
