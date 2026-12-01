export default function AppLoading() {
  return (
    <div className="min-h-screen flex">
      <div className="hidden md:block w-64 shrink-0 bg-brand-950/95" />
      <div className="flex-1 min-w-0">
        <div className="h-16 border-b border-slate-200 bg-white/80" />
        <div className="p-4 md:p-6 space-y-5 animate-pulse">
          <div className="h-8 w-52 rounded-lg bg-slate-200" />
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-28 rounded-2xl bg-white border border-slate-100" />
            ))}
          </div>
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
            <div className="xl:col-span-2 h-96 rounded-2xl bg-white border border-slate-100" />
            <div className="h-96 rounded-2xl bg-white border border-slate-100" />
          </div>
        </div>
      </div>
    </div>
  )
}
