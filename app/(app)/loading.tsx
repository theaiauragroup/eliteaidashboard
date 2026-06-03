export default function Loading() {
  return (
    <div className="animate-pulse">
      {/* Header */}
      <div className="mb-7 border-b border-border pb-6">
        <div className="mb-3 h-2.5 w-20 rounded-full bg-border" />
        <div className="h-8 w-56 rounded-lg bg-border" />
        <div className="mt-3 h-3 w-80 max-w-full rounded-full bg-border/70" />
      </div>

      {/* Stat row */}
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="card-surface p-4">
            <div className="mb-4 h-2.5 w-16 rounded-full bg-border" />
            <div className="h-7 w-24 rounded-lg bg-border" />
            <div className="mt-3 h-2.5 w-20 rounded-full bg-border/70" />
          </div>
        ))}
      </div>

      {/* Body panels */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-5">
        <div className="card-surface h-80 lg:col-span-3" />
        <div className="card-surface h-80 lg:col-span-2" />
      </div>
    </div>
  );
}
