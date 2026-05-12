export default function Loading() {
  return (
    <div className="max-w-[1240px] mx-auto w-full px-5 sm:px-10 py-12 sm:py-16 flex flex-col gap-10">
      <header className="flex flex-col gap-3 max-w-[60ch]">
        <div className="h-3 w-32 shimmer bg-[color:var(--color-hairline)]/20" />
        <div className="h-12 w-3/4 shimmer bg-[color:var(--color-hairline)]/20" />
        <div className="h-4 w-full shimmer bg-[color:var(--color-hairline)]/20" />
      </header>

      <div className="grid grid-cols-1 md:grid-cols-[minmax(0,360px)_1fr] gap-10">
        <aside className="flex flex-col gap-6">
          <div className="h-5 w-40 shimmer bg-[color:var(--color-hairline)]/20" />
          <div className="h-10 w-full shimmer bg-[color:var(--color-hairline)]/20" />
          <div className="h-5 w-24 shimmer bg-[color:var(--color-hairline)]/20" />
          <div className="h-20 w-full shimmer bg-[color:var(--color-hairline)]/20" />
          <div className="h-10 w-44 shimmer bg-[color:var(--color-hairline)]/20" />
        </aside>
        <section className="flex flex-col gap-4">
          <div className="h-6 w-32 shimmer bg-[color:var(--color-hairline)]/20" />
          <div className="border border-[color:var(--color-hairline)]/30 px-6 py-16">
            <div className="h-4 w-1/2 mx-auto shimmer bg-[color:var(--color-hairline)]/20" />
          </div>
        </section>
      </div>
    </div>
  );
}
