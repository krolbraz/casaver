export default function PlantLoading() {
  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8">
      <div className="h-4 w-28 animate-pulse rounded bg-[#CDBC99]/35" />
      <div className="h-56 w-full animate-pulse rounded-2xl bg-[#F7F5EE]" />
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="aspect-[9/16] w-full animate-pulse rounded-xl bg-[#F7F5EE]"
          />
        ))}
      </div>
    </div>
  );
}
