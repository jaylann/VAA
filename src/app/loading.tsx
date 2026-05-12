export default function Loading() {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center gap-6 px-6">
      <p className="serif text-2xl italic text-[color:var(--color-ink-soft)]">
        wird geladen…
      </p>
      <div className="w-48 h-[2px] overflow-hidden bg-[color:var(--color-hairline)]/20">
        <div className="h-full w-1/3 shimmer bg-[color:var(--color-hairline)]/60" />
      </div>
    </div>
  );
}
