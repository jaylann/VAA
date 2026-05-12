import { Fragment } from "react";
import { CitationFootnote, type CitationPayload } from "./CitationFootnote";

interface Props {
  paragraphs: string[];
  citations?: Record<string, CitationPayload>;
}

const TOKEN_RE = /\[([SV]\d+)\]/g;

export function NarrativeBlock({ paragraphs, citations }: Props) {
  const indexById = new Map<string, number>();

  function renderParagraph(p: string, pi: number) {
    const nodes: React.ReactNode[] = [];
    let lastIdx = 0;
    let match: RegExpExecArray | null;
    TOKEN_RE.lastIndex = 0;
    while ((match = TOKEN_RE.exec(p)) !== null) {
      const id = match[1];
      const start = match.index;
      if (start > lastIdx) nodes.push(p.slice(lastIdx, start));
      let idx = indexById.get(id);
      if (idx === undefined) {
        idx = indexById.size + 1;
        indexById.set(id, idx);
      }
      const payload = citations?.[id];
      if (payload) {
        nodes.push(
          <CitationFootnote
            key={`${pi}-${start}`}
            id={`${pi}-${id}`}
            index={idx}
            payload={payload}
          />,
        );
      } else {
        nodes.push(
          <sup key={`${pi}-${start}`} className="footnote-sup">
            [{idx}]
          </sup>,
        );
      }
      lastIdx = start + match[0].length;
    }
    if (lastIdx < p.length) nodes.push(p.slice(lastIdx));
    return nodes;
  }

  return (
    <div className="flex flex-col gap-5 max-w-prose">
      {paragraphs.map((p, i) => (
        <p
          key={i}
          className={`serif text-[18px] md:text-[19px] leading-relaxed text-[color:var(--color-ink)] ${
            i === 0
              ? "first-letter:font-display first-letter:text-[5em] first-letter:float-left first-letter:leading-[.8] first-letter:mr-3 first-letter:mt-1"
              : ""
          }`}
        >
          {renderParagraph(p, i).map((n, j) => (
            <Fragment key={j}>{n}</Fragment>
          ))}
        </p>
      ))}
    </div>
  );
}

export default NarrativeBlock;
