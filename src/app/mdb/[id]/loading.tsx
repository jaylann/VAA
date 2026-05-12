export default function Loading() {
  return (
    <div className="flex flex-col">
      <section className="border-b border-[color:var(--color-hairline)]/25">
        <div className="max-w-[1240px] mx-auto px-5 sm:px-10 py-10 sm:py-14">
          <div className="flex items-center justify-between mb-6">
            <div className="h-3 w-24 shimmer bg-[color:var(--color-hairline)]/20" />
            <div className="h-3 w-32 shimmer bg-[color:var(--color-hairline)]/20" />
          </div>
          <div className="flex flex-col md:flex-row items-start md:items-center gap-6 md:gap-10 pl-6 sm:pl-8 border-l-[4px] border-[color:var(--color-hairline)]/40">
            <div
              className="rounded-full shimmer bg-[color:var(--color-hairline)]/20"
              style={{ width: 120, height: 120 }}
            />
            <div className="flex flex-col gap-3 w-full max-w-[36rem]">
              <div className="h-3 w-36 shimmer bg-[color:var(--color-hairline)]/20" />
              <div className="h-12 w-3/4 shimmer bg-[color:var(--color-hairline)]/20" />
              <div className="h-4 w-1/2 shimmer bg-[color:var(--color-hairline)]/20" />
            </div>
          </div>
        </div>
      </section>

      <section className="border-b border-[color:var(--color-hairline)]/25 bg-[color:var(--color-paper-2)]/30">
        <div className="max-w-[1240px] mx-auto grid grid-cols-2 md:grid-cols-4 divide-x divide-[color:var(--color-hairline)]/25">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="flex flex-col gap-3 px-5 sm:px-8 py-7 sm:py-9">
              <div className="h-3 w-20 shimmer bg-[color:var(--color-hairline)]/20" />
              <div className="h-10 w-24 shimmer bg-[color:var(--color-hairline)]/20" />
            </div>
          ))}
        </div>
      </section>

      <section className="max-w-[1240px] mx-auto w-full px-5 sm:px-10 py-10">
        <div className="flex items-end gap-1 border-b border-[color:var(--color-hairline)]/30 pb-3">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-4 w-24 shimmer bg-[color:var(--color-hairline)]/20"
            />
          ))}
        </div>
        <div className="flex flex-col gap-3 py-8 max-w-prose">
          <div className="h-4 w-3/4 shimmer bg-[color:var(--color-hairline)]/20" />
          <div className="h-4 w-full shimmer bg-[color:var(--color-hairline)]/20" />
          <div className="h-4 w-5/6 shimmer bg-[color:var(--color-hairline)]/20" />
          <div className="h-4 w-2/3 shimmer bg-[color:var(--color-hairline)]/20" />
        </div>
      </section>
    </div>
  );
}
