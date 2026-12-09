export default function Loading() {
  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8">
      <div className="h-5 w-40 animate-pulse rounded-lg bg-[#CDBC99]/35" />
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="space-y-2">
            <div className="aspect-[9/16] w-full animate-pulse rounded-xl bg-[#F7F5EE]" />
            <div className="h-3 w-16 animate-pulse rounded bg-[#CDBC99]/30" />
            <div className="h-4 w-28 animate-pulse rounded bg-[#CDBC99]/40" />
          </div>
        ))}
      </div>
    </div>
  );
}
