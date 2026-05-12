interface Props {
  asOf?: string;
}

export function SiteFooter({ asOf }: Props) {
  return (
    <footer className="mt-16 border-t border-[color:var(--color-hairline)]/30">
      <div className="max-w-[1240px] mx-auto px-5 sm:px-8 py-10 grid grid-cols-1 md:grid-cols-[1fr_auto] gap-6 items-start">
        <div className="flex flex-col gap-3">
          <span className="kicker">Quellen</span>
          <ul className="flex flex-wrap gap-x-6 gap-y-2 text-[13px]">
            <li>
              <a
                href="https://www.abgeordnetenwatch.de"
                target="_blank"
                rel="noopener noreferrer"
                className="underline decoration-[color:var(--color-hairline)]/40 underline-offset-4 hover:decoration-[color:var(--color-alarm)] hover:text-[color:var(--color-alarm)]"
              >
                abgeordnetenwatch.de · CC0 ↗
              </a>
            </li>
            <li>
              <a
                href="https://www.bundestag.de/services/opendata"
                target="_blank"
                rel="noopener noreferrer"
                className="underline decoration-[color:var(--color-hairline)]/40 underline-offset-4 hover:decoration-[color:var(--color-alarm)] hover:text-[color:var(--color-alarm)]"
              >
                bundestag.de · Plenarprotokolle ↗
              </a>
            </li>
            <li>
              <a
                href="/methodik"
                className="underline decoration-[color:var(--color-hairline)]/40 underline-offset-4 hover:decoration-[color:var(--color-alarm)] hover:text-[color:var(--color-alarm)]"
              >
                Methodik
              </a>
            </li>
            <li>
              <a
                href="https://github.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="underline decoration-[color:var(--color-hairline)]/40 underline-offset-4 hover:decoration-[color:var(--color-alarm)] hover:text-[color:var(--color-alarm)]"
              >
                GitHub ↗
              </a>
            </li>
          </ul>
        </div>
        <div className="flex flex-col gap-1 md:items-end">
          <span className="serif text-xl leading-none">VAA</span>
          <span className="kicker text-[color:var(--color-ink-soft)]">
            Letzte Aktualisierung: {asOf ?? "—"}
          </span>
        </div>
      </div>
    </footer>
  );
}

export default SiteFooter;
