interface Props {
  label: string;
  className?: string;
}

export function TopicChip({ label, className }: Props) {
  return (
    <span
      className={`inline-flex items-center gap-2 px-3 py-1 mono text-[11px] uppercase tracking-wider border border-[color:var(--color-hairline)]/30 rounded-full bg-[color:var(--color-paper-2)] ${className ?? ""}`.trim()}
    >
      <span
        aria-hidden="true"
        className="inline-block w-1.5 h-1.5 rounded-full bg-[color:var(--color-alarm)]"
      />
      {label}
    </span>
  );
}

export default TopicChip;
