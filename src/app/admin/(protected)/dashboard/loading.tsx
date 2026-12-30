export default function DashboardLoading() {
  return (
    <div className="space-y-6 animate-pulse" aria-busy="true" aria-label="Loading dashboard">
      {/* Executive Hero Banner skeleton */}
      <div className="rounded-2xl border border-adm-border bg-adm-surface p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <div className="h-5 w-20 rounded-full bg-adm-surface-2" />
          <div className="h-5 w-32 rounded-full bg-adm-surface-2/70" />
        </div>
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="h-8 w-64 max-w-full rounded-lg bg-adm-surface-2" />
            <div className="h-4 w-96 max-w-full rounded bg-adm-surface-2/70" />
          </div>
          <div className="flex gap-2">
            <div className="h-9 w-28 rounded-lg bg-adm-surface-2" />
            <div className="h-9 w-28 rounded-lg bg-adm-surface-2" />
            <div className="h-9 w-24 rounded-lg bg-adm-surface-2" />
          </div>
        </div>
      </div>

      {/* Funnel & 14-Day Velocity strip skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 rounded-2xl border border-adm-border bg-adm-surface p-5 space-y-4">
          <div className="h-5 w-48 rounded bg-adm-surface-2" />
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[0, 1, 2, 3].map((idx) => (
              <div key={idx} className="h-24 rounded-xl bg-adm-surface-2/60" />
            ))}
          </div>
        </div>
        <div className="lg:col-span-5 rounded-2xl border border-adm-border bg-adm-surface p-5 space-y-4">
          <div className="h-5 w-40 rounded bg-adm-surface-2" />
          <div className="h-32 rounded-xl bg-adm-surface-2/60" />
        </div>
      </div>

      {/* KPI Cards skeleton */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((idx) => (
          <div
            key={idx}
            className="rounded-2xl border border-adm-border bg-adm-surface p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <div className="h-10 w-10 rounded-xl bg-adm-surface-2" />
              <div className="h-4 w-4 rounded bg-adm-surface-2" />
            </div>
            <div className="space-y-2">
              <div className="h-8 w-16 rounded-md bg-adm-surface-2" />
              <div className="h-3.5 w-28 rounded bg-adm-surface-2/70" />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
