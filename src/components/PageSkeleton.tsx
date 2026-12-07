/** Squelette affiché le temps que le contenu propre à l'URL arrive (navigation instantanée). */
export function PageSkeleton({ width = "max-w-5xl" }: { width?: string }) {
  return (
    <div aria-busy className={`mx-auto w-full ${width} animate-pulse px-4 py-10 sm:py-14`}>
      <div className="h-4 w-32 rounded bg-card" />
      <div className="mt-8 h-10 w-2/3 rounded-lg bg-card" />
      <div className="mt-4 h-5 w-1/2 rounded bg-card" />
      <div className="mt-10 grid gap-4 sm:grid-cols-2">
        <div className="h-28 rounded-2xl bg-card" />
        <div className="h-28 rounded-2xl bg-card" />
      </div>
    </div>
  );
}
