import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/PageSkeleton";
import { PlayBadge } from "@/components/PlayBadge";
import { getMode } from "@/modes";
import { TitleOrnament, UniverseFrame } from "@/themes/UniverseFrame";
import { getUniverse, isPlayable, UNIVERSES } from "@/universes";

export async function generateStaticParams() {
  return UNIVERSES.filter(isPlayable).map((u) => ({ universe: u.id }));
}

export async function generateMetadata({ params }: PageProps<"/[universe]">): Promise<Metadata> {
  const universe = getUniverse((await params).universe);
  return universe ? { title: universe.name, description: `Mini-jeux ${universe.name} : ${universe.tagline}` } : {};
}

export default function UniversePage({ params }: PageProps<"/[universe]">) {
  // Le contenu dépend de l'URL : il est lu dans un Suspense pour que la navigation reste instantanée.
  return (
    <main className="flex flex-1 flex-col">
      <Suspense fallback={<PageSkeleton />}>
        <UniverseContent params={params} />
      </Suspense>
    </main>
  );
}

async function UniverseContent({ params }: { params: PageProps<"/[universe]">["params"] }) {
  const universe = getUniverse((await params).universe);
  if (!universe || !isPlayable(universe)) notFound();

  return (
    <UniverseFrame universeId={universe.id} accent={universe.accent}>
      <div className="mx-auto w-full max-w-5xl px-4 py-10 sm:py-14">
        <Link href="/" className="text-sm text-muted hover:text-fg">
          ← Tous les univers
        </Link>
        <div className="universe-hero">
          <p className="mt-8 text-xs font-medium tracking-wide text-muted uppercase">{universe.kind}</p>
          <h1 className="universe-title mt-2 font-display text-4xl font-bold tracking-tight text-fg sm:text-5xl">{universe.name}</h1>
          <TitleOrnament universeId={universe.id} className="mx-auto mt-3" />
          <p className="mt-3 text-lg text-muted">{universe.tagline}</p>
        </div>

        <ul className="mt-10 grid gap-4 sm:grid-cols-2">
          {universe.planned.map((id) => {
            const mode = getMode(id);
            if (!mode) return null;
            const live = universe.modes[id];
            const inner = (
              <>
                <div className="flex items-center justify-between gap-3">
                  <h2 className="font-display text-xl font-semibold text-fg">{mode.name}</h2>
                  {live ? (
                    <PlayBadge universeId={universe.id} modeId={id} />
                  ) : (
                    <span className="rounded-full bg-card-2 px-3 py-1 text-xs text-muted">Bientôt</span>
                  )}
                </div>
                <p className="mt-2 text-sm text-muted">{mode.description}</p>
              </>
            );
            return (
              <li key={id}>
                {live ? (
                  <Link
                    href={`/${universe.id}/${id}`}
                    className="universe-card block h-full rounded-2xl border border-line bg-card p-5 transition hover:-translate-y-0.5 hover:border-accent/60"
                  >
                    {inner}
                  </Link>
                ) : (
                  <div className="h-full rounded-2xl border border-line/60 bg-card/50 p-5 opacity-70">{inner}</div>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </UniverseFrame>
  );
}
