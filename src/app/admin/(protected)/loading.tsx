export default function AdminLoading() {
  return (
    <div className="space-y-6 animate-pulse" aria-busy="true" aria-label="Loading admin page">
      {/* Header skeleton */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-5 border-b border-adm-border">
        <div className="space-y-2">
          <div className="h-7 w-48 rounded-lg bg-adm-surface-2" />
          <div className="h-4 w-72 max-w-full rounded-md bg-adm-surface-2/70" />
        </div>
        <div className="h-9 w-36 rounded-lg bg-adm-surface-2" />
      </div>

      {/* Stat / toolbar strip skeleton */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[0, 1, 2, 3].map((idx) => (
          <div
            key={idx}
            className="rounded-xl border border-adm-border bg-adm-surface p-5 space-y-3"
          >
            <div className="flex items-center justify-between">
              <div className="h-3.5 w-24 rounded bg-adm-surface-2" />
              <div className="h-8 w-8 rounded-lg bg-adm-surface-2" />
            </div>
            <div className="h-7 w-16 rounded-md bg-adm-surface-2" />
          </div>
        ))}
      </div>

      {/* Main surface skeleton */}
      <div className="rounded-xl border border-adm-border bg-adm-surface p-5 space-y-4">
        <div className="flex flex-wrap gap-3">
          <div className="h-9 flex-1 min-w-[200px] rounded-lg bg-adm-surface-2" />
          <div className="h-9 w-36 rounded-lg bg-adm-surface-2" />
        </div>
        <div className="space-y-2.5 pt-2">
          {[0, 1, 2, 3, 4].map((row) => (
            <div
              key={row}
              className="h-14 rounded-lg border border-adm-border/60 bg-adm-surface-2/40"
            />
          ))}
        </div>
      </div>
    </div>
  )
}
