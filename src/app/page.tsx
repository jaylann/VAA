import Link from "next/link";
import { dataset } from "@/data/theses";
import { mdbDataset } from "@/data/mdbs";
import { StatCounter } from "@/components/StatCounter";

export const revalidate = 3600;

const PERIOD_START = "2025-03-25"; // 21. Bundestag konstituiert

interface StatsPayload {
  mdbs: number;
  speeches: number;
  chunks: number;
  asOf: string;
}

async function loadStats(): Promise<StatsPayload | null> {
  try {
    const url = process.env.NEXT_PUBLIC_SITE_URL
      ? `${process.env.NEXT_PUBLIC_SITE_URL}/api/stats`
      : "http://localhost:3000/api/stats";
    const res = await fetch(url, { next: { revalidate: 3600 } });
    if (!res.ok) return null;
    return (await res.json()) as StatsPayload;
  } catch {
    return null;
  }
}

function daysSince(iso: string): number {
  const start = new Date(iso).getTime();
  const now = Date.now();
  return Math.max(0, Math.floor((now - start) / (1000 * 60 * 60 * 24)));
}

export default async function HomePage() {
  const stats = await loadStats();
  const mdbCount =
    stats?.mdbs ?? Object.keys(mdbDataset.mdbs ?? {}).length;
  const speechCount = stats?.speeches ?? 0;
  const votesCount = dataset.theses.length;
  const periodDays = daysSince(PERIOD_START);

  return (
    <div className="flex flex-col">
      {/* Hero */}
      <section className="px-6 sm:px-10 pt-16 sm:pt-28 pb-16 sm:pb-24 max-w-[1400px] mx-auto w-full">
        <div className="flex flex-col gap-8">
          <span className="kicker">VAA — DER EHRLICHSTE BUNDESTAG</span>
          <h1 className="display-1 max-w-[18ch]">
            Was sagen sie.{" "}
            <span className="italic">Wie stimmen sie.</span>{" "}
            <span className="text-[color:var(--color-alarm)]">Beides hier.</span>
          </h1>
          <p className="lede max-w-[60ch]">
            Bundestags-Reden, Abstimmungen und Wahlprogramme nebeneinander.
            Frag jede:n MdB direkt. Lass sie miteinander streiten.
          </p>
          <div className="flex flex-wrap items-center gap-4 mt-4">
            <Link
              href="/mdbs"
              className="mono text-[12px] uppercase tracking-wider px-6 py-3 border border-[color:var(--color-ink)] bg-[color:var(--color-ink)] text-[color:var(--color-paper)] hover:bg-[color:var(--color-alarm)] hover:border-[color:var(--color-alarm)] transition-colors"
            >
              MdB-Profile entdecken ↗
            </Link>
            <Link
              href="/debate"
              className="mono text-[12px] uppercase tracking-wider px-6 py-3 border border-[color:var(--color-ink)] hover:bg-[color:var(--color-ink)] hover:text-[color:var(--color-paper)] transition-colors"
            >
              Diskussion starten ↗
            </Link>
          </div>
        </div>
      </section>

      {/* Live counters */}
      <section className="border-y border-[color:var(--color-hairline)]/25 bg-[color:var(--color-paper-2)]/30">
        <div className="max-w-[1400px] mx-auto w-full grid grid-cols-2 md:grid-cols-4 divide-x divide-[color:var(--color-hairline)]/25">
          <CounterTile
            kicker="MdBs"
            value={mdbCount}
            suffix=""
          />
          <CounterTile
            kicker="Reden im Korpus"
            value={speechCount}
            suffix=""
          />
          <CounterTile
            kicker="Abstimmungen ausgewertet"
            value={votesCount}
            suffix=""
          />
          <CounterTile
            kicker="Tage im 21. Bundestag"
            value={periodDays}
            suffix=""
          />
        </div>
      </section>

      {/* Three door cards */}
      <section className="px-6 sm:px-10 py-20 sm:py-28 max-w-[1400px] mx-auto w-full">
        <div className="flex flex-col gap-3 mb-14 max-w-[60ch]">
          <span className="kicker">Drei Eingänge</span>
          <h2 className="display-2">Was möchtest du sehen?</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-px bg-[color:var(--color-hairline)]/30 border-y border-[color:var(--color-hairline)]/30">
          <DoorCard
            href="/debate"
            kicker="Diskussionsrunde"
            title="Sie sollen reden — nicht nur über sich."
            description="Wähle 2–4 MdBs, gib ein Thema vor, und sieh, wie sie sich gegenseitig zitieren — moderiert, mit Quellen."
            railColor="var(--color-alarm)"
            illustration={<RingsIllustration />}
          />
          <DoorCard
            href="/mdbs"
            kicker="MdB-Profile"
            title="Profil, Stimmen, Reden — und ein Chat."
            description="Alle 627 MdBs durchsuchbar. Loyalität, Wahlversprechen-Treue, Reden im Plenum — und ein Persona-Chat."
            railColor="var(--color-ink)"
            illustration={<StackIllustration />}
          />
          <DoorCard
            href="/parties"
            kicker="Parteien-Bilanz"
            title="Was sie versprachen. Wie sie stimmten."
            description="Pro Fraktion: gebrochene Wahlversprechen, durchschnittliche Loyalität, größte Abweichler:innen."
            railColor="var(--color-cdu_csu)"
            illustration={<BarsIllustration />}
          />
        </div>
      </section>

      {/* Editorial methodology preview */}
      <section className="border-t border-[color:var(--color-hairline)]/30 px-6 sm:px-10 py-16 sm:py-20 max-w-[1400px] mx-auto w-full">
        <div className="grid grid-cols-1 md:grid-cols-[260px_1fr] gap-8 md:gap-16 mb-10">
          <span className="kicker">Inhalt · Acht Abstimmungen</span>
          <p className="serif text-2xl sm:text-3xl leading-snug max-w-[60ch] text-[color:var(--color-ink)]">
            Jede These ist eine echte{" "}
            <em className="italic">Namentliche Abstimmung</em>{" "}
            — kein Wahlprogramm-Geschwurbel, sondern Drucksache + Datum.
          </p>
        </div>
        <ol className="grid grid-cols-1 md:grid-cols-2 gap-x-12">
          {dataset.theses.map((t, i) => (
            <li
              key={t.id}
              className="grid grid-cols-[auto_auto_1fr_auto] gap-x-4 sm:gap-x-6 items-baseline border-t border-[color:var(--color-hairline)]/25 py-5"
            >
              <span className="mono text-xs text-[color:var(--color-ink-soft)] tabular-nums">
                {String(i + 1).padStart(2, "0")}
              </span>
              <span className="kicker hidden sm:inline">{t.topic}</span>
              <span className="serif text-base sm:text-lg leading-snug">
                {t.thesis}
              </span>
              <span className="mono text-[11px] text-[color:var(--color-ink-soft)] tabular-nums whitespace-nowrap">
                {t.pollDate}
              </span>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}

function CounterTile({
  kicker,
  value,
  suffix,
}: {
  kicker: string;
  value: number;
  suffix: string;
}) {
  return (
    <div className="flex flex-col gap-2 px-6 sm:px-8 py-8 sm:py-10">
      <span className="kicker">{kicker}</span>
      <span
        className="serif font-medium leading-none tabular-nums"
        style={{ fontSize: "clamp(2rem, 4vw, 3rem)" }}
      >
        <StatCounter value={value} suffix={suffix} duration={1.6} />
      </span>
    </div>
  );
}

function DoorCard({
  href,
  kicker,
  title,
  description,
  railColor,
  illustration,
}: {
  href: string;
  kicker: string;
  title: string;
  description: string;
  railColor: string;
  illustration: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className="group relative flex flex-col gap-5 bg-[color:var(--color-paper)] px-7 sm:px-9 py-10 sm:py-14 min-h-[360px] overflow-hidden transition-colors duration-300 hover:bg-[color:var(--color-paper-2)]/60"
    >
      <span
        aria-hidden="true"
        className="absolute left-0 top-0 bottom-0 w-1 origin-top scale-y-0 group-hover:scale-y-100 transition-transform duration-500 ease-out"
        style={{ background: railColor }}
      />
      <div className="absolute right-4 top-4 opacity-50 group-hover:opacity-100 transition-opacity">
        {illustration}
      </div>
      <span className="kicker" style={{ color: railColor }}>
        {kicker}
      </span>
      <h3
        className="serif font-medium leading-[1.05] tracking-[-0.01em] max-w-[18ch]"
        style={{ fontSize: "clamp(1.5rem, 2.4vw, 2rem)" }}
      >
        {title}
      </h3>
      <p className="text-[15px] leading-relaxed text-[color:var(--color-ink-soft)] max-w-[42ch]">
        {description}
      </p>
      <span
        aria-hidden="true"
        className="mt-auto mono text-[11px] uppercase tracking-wider flex items-center gap-2 group-hover:text-[color:var(--color-alarm)] transition-colors"
      >
        Eintreten <span className="text-base">→</span>
      </span>
    </Link>
  );
}

function RingsIllustration() {
  return (
    <svg width="120" height="120" viewBox="0 0 120 120" fill="none" aria-hidden="true">
      <circle cx="60" cy="60" r="55" stroke="currentColor" strokeOpacity="0.2" />
      <circle cx="60" cy="60" r="40" stroke="currentColor" strokeOpacity="0.25" />
      <circle cx="60" cy="60" r="25" stroke="currentColor" strokeOpacity="0.3" />
      <circle cx="60" cy="5" r="3" fill="var(--color-spd)" />
      <circle cx="115" cy="60" r="3" fill="var(--color-cdu_csu)" />
      <circle cx="60" cy="115" r="3" fill="var(--color-gruene)" />
      <circle cx="5" cy="60" r="3" fill="var(--color-afd)" />
      <circle cx="100" cy="100" r="3" fill="var(--color-linke)" />
    </svg>
  );
}

function StackIllustration() {
  return (
    <svg width="120" height="120" viewBox="0 0 120 120" fill="none" aria-hidden="true">
      <circle cx="40" cy="40" r="18" stroke="currentColor" strokeOpacity="0.3" />
      <circle cx="65" cy="55" r="18" stroke="currentColor" strokeOpacity="0.45" />
      <circle cx="90" cy="70" r="18" stroke="currentColor" strokeOpacity="0.6" />
    </svg>
  );
}

function BarsIllustration() {
  return (
    <svg width="120" height="120" viewBox="0 0 120 120" fill="none" aria-hidden="true">
      <line x1="20" y1="110" x2="20" y2="40" stroke="currentColor" strokeOpacity="0.5" strokeWidth="1" />
      <line x1="40" y1="110" x2="40" y2="60" stroke="currentColor" strokeOpacity="0.5" strokeWidth="1" />
      <line x1="60" y1="110" x2="60" y2="20" stroke="currentColor" strokeOpacity="0.5" strokeWidth="1" />
      <line x1="80" y1="110" x2="80" y2="70" stroke="currentColor" strokeOpacity="0.5" strokeWidth="1" />
      <line x1="100" y1="110" x2="100" y2="50" stroke="currentColor" strokeOpacity="0.5" strokeWidth="1" />
      <line x1="10" y1="110" x2="110" y2="110" stroke="currentColor" strokeOpacity="0.7" strokeWidth="1" />
    </svg>
  );
}
