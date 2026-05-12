import type { MdbStats } from "@/lib/transparency";

type Props = {
  stats: MdbStats;
};

function StatCard({
  label,
  value,
  unit,
  hint,
  tone,
}: {
  label: string;
  value: string | number;
  unit?: string;
  hint?: string;
  tone?: "alarm" | "default";
}) {
  return (
    <div className="flex flex-col gap-2 border border-[color:var(--color-hairline)]/40 bg-[color:var(--color-paper-2)]/30 px-5 py-5">
      <span className="kicker text-[color:var(--color-ink-soft)]">{label}</span>
      <span
        className="serif font-medium tabular-nums leading-none"
        style={{
          fontSize: "clamp(2rem, 4.5vw, 3rem)",
          color:
            tone === "alarm"
              ? "var(--color-alarm)"
              : "var(--color-ink)",
        }}
      >
        {value}
        {unit && (
          <span className="text-[color:var(--color-ink-soft)] text-base align-top ml-1">
            {unit}
          </span>
        )}
      </span>
      {hint && (
        <span className="kicker text-[10px] text-[color:var(--color-ink-soft)]">
          {hint}
        </span>
      )}
    </div>
  );
}

export function MdbStatsHeader({ stats }: Props) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-[color:var(--color-hairline)]/40">
      <StatCard
        label="Fraktionstreue"
        value={stats.partyLoyaltyPct}
        unit="%"
        hint={`${stats.loyaltyMatches} / ${stats.loyaltyDenominator} Abstimmungen`}
      />
      <StatCard
        label="Wahlversprechen-Treue"
        value={stats.promiseLoyaltyPct}
        unit="%"
        hint={`${stats.promiseMatches} / ${stats.promiseDenominator} Versprechen`}
      />
      <StatCard
        label="Abweichungen"
        value={stats.dissents.length}
        hint={
          stats.dissents.length === 0
            ? "Immer mit Fraktion"
            : "Brach mit Fraktion"
        }
        tone={stats.dissents.length > 0 ? "alarm" : "default"}
      />
      <StatCard
        label="Nicht abgestimmt"
        value={stats.noShowRate}
        unit="%"
        hint={`${stats.totalTheses - stats.attendance} / ${stats.totalTheses} verpasst`}
      />
    </div>
  );
}
