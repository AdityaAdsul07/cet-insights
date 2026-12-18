export function StatStripSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {Array.from({ length: 4 }).map((_, i) => (
        <div
          key={i}
          className="h-24 animate-pulse rounded-2xl border border-hairline bg-card p-4"
        >
          <div className="h-3 w-20 rounded bg-muted-surface" />
          <div className="mt-4 h-7 w-16 rounded bg-muted-surface" />
        </div>
      ))}
    </div>
  );
}

export function ChartCardSkeleton({ heightClass = 'h-72' }: { heightClass?: string }) {
  return (
    <div className="animate-pulse rounded-2xl border border-hairline bg-card p-5">
      <div className="flex items-center justify-between">
        <div className="h-5 w-44 rounded bg-muted-surface" />
        <div className="h-4 w-20 rounded bg-muted-surface" />
      </div>
      <div className={`mt-5 w-full rounded-xl bg-muted-surface/70 ${heightClass}`} />
    </div>
  );
}

export function QuestionSkeleton() {
  return (
    <div className="animate-pulse rounded-2xl border border-hairline bg-card p-5 sm:p-7">
      <div className="flex items-center justify-between">
        <div className="h-5 w-36 rounded bg-muted-surface" />
        <div className="h-6 w-20 rounded-full bg-muted-surface" />
      </div>
      <div className="mt-6 space-y-2.5">
        <div className="h-4 w-full rounded bg-muted-surface" />
        <div className="h-4 w-5/6 rounded bg-muted-surface" />
      </div>
      <div className="mt-6 space-y-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-14 w-full rounded-xl bg-muted-surface/80" />
        ))}
      </div>
    </div>
  );
}
