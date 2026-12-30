export default function ContentEditorLoading() {
  return (
    <div className="space-y-6 animate-pulse" aria-busy="true" aria-label="Loading content editor">
      <div className="space-y-2 pb-5 border-b border-adm-border">
        <div className="h-7 w-44 rounded-lg bg-adm-surface-2" />
        <div className="h-4 w-[32rem] max-w-full rounded bg-adm-surface-2/70" />
      </div>

      <div className="lg:grid lg:grid-cols-[248px_minmax(0,1fr)] lg:gap-6 items-start">
        <div className="hidden lg:block rounded-xl border border-adm-border bg-adm-surface p-2 space-y-1.5">
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
            <div key={i} className="h-11 rounded-lg bg-adm-surface-2/60" />
          ))}
        </div>

        <div className="rounded-xl border border-adm-border bg-adm-surface p-6 space-y-5">
          <div className="h-5 w-52 rounded bg-adm-surface-2" />
          <div className="space-y-3">
            <div className="h-11 rounded-lg bg-adm-surface-2/60" />
            <div className="h-24 rounded-lg bg-adm-surface-2/60" />
            <div className="h-24 rounded-lg bg-adm-surface-2/60" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="h-11 rounded-lg bg-adm-surface-2/60" />
            <div className="h-11 rounded-lg bg-adm-surface-2/60" />
          </div>
        </div>
      </div>
    </div>
  )
}
