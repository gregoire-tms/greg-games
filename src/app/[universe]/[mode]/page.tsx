import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/PageSkeleton";
import { getMode, type ModeId } from "@/modes";
import { CarteGame } from "@/modes/carte/CarteGame";
import { CitationGame } from "@/modes/citation/CitationGame";
import { QuizGame } from "@/modes/quiz/QuizGame";
import { ClassicGame } from "@/modes/classic/ClassicGame";
import { ZoomGame } from "@/modes/zoom/ZoomGame";
import { TitleOrnament, UniverseFrame } from "@/themes/UniverseFrame";
import { getUniverse, isPlayable, UNIVERSES } from "@/universes";

type Params = PageProps<"/[universe]/[mode]">["params"];

export async function generateStaticParams() {
  return UNIVERSES.filter(isPlayable).flatMap((u) => (Object.keys(u.modes) as ModeId[]).map((mode) => ({ universe: u.id, mode })));
}

async function resolve(params: Params) {
  const { universe: universeId, mode: modeId } = await params;
  const universe = getUniverse(universeId);
  const mode = getMode(modeId);
  if (!universe || !isPlayable(universe) || !mode || !universe.modes[mode.id]) return null;
  return { universe, mode };
}

export async function generateMetadata({ params }: PageProps<"/[universe]/[mode]">): Promise<Metadata> {
  const found = await resolve(params);
  return found ? { title: `${found.universe.name} · ${found.mode.name}`, description: found.mode.description } : {};
}

export default function ModePage({ params }: PageProps<"/[universe]/[mode]">) {
  // Le contenu dépend de l'URL : il est lu dans un Suspense pour que la navigation reste instantanée.
  return (
    <main className="flex flex-1 flex-col">
      <Suspense fallback={<PageSkeleton width="max-w-4xl" />}>
        <ModeContent params={params} />
      </Suspense>
    </main>
  );
}

async function ModeContent({ params }: { params: Params }) {
  const found = await resolve(params);
  if (!found) notFound();
  const { universe, mode } = found;

  let game: React.ReactNode = null;
  if (mode.id === "classique" && universe.classique) {
    game = <ClassicGame universeId={universe.id} universeName={universe.name} config={universe.classique} />;
  }
  if (mode.id === "zoom" && universe.zoom) {
    game = <ZoomGame universeId={universe.id} universeName={universe.name} config={universe.zoom} />;
  }
  if (mode.id === "citation" && universe.citation) {
    game = <CitationGame universeId={universe.id} universeName={universe.name} config={universe.citation} />;
  }
  if (mode.id === "description" && universe.description) {
    game = <CitationGame universeId={universe.id} universeName={universe.name} config={universe.description} mode={mode} />;
  }
  if (mode.id === "carte" && universe.carte) {
    game = <CarteGame universeId={universe.id} universeName={universe.name} config={universe.carte} />;
  }
  if (mode.id === "quiz" && universe.quiz) {
    game = <QuizGame universeId={universe.id} universeName={universe.name} config={universe.quiz} />;
  }
  if (!game) notFound();

  return (
    <UniverseFrame universeId={universe.id} accent={universe.accent}>
      <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:py-12">
        <Link href={`/${universe.id}`} className="text-sm text-muted hover:text-fg">
          ← {universe.name}
        </Link>
        <h1 className="mode-title mt-6 text-center font-display text-3xl font-bold tracking-tight text-fg sm:text-4xl">
          {universe.name} <span className="text-accent">· {mode.name}</span>
        </h1>
        <TitleOrnament universeId={universe.id} className="mx-auto mt-2 block" />
        <div className="mt-8" />
        {game}
        {universe.sources && (
          <p className="mt-10 text-center text-xs text-muted">
            Sources :{" "}
            {universe.sources.map((s, i) => (
              <span key={s.url}>
                {i > 0 && ", "}
                <a href={s.url} target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-fg">
                  {s.label}
                </a>
                {s.license && ` (${s.license})`}
              </span>
            ))}
            . {universe.name} © {universe.owner.replace(/\.$/, "")}.
          </p>
        )}
      </div>
    </UniverseFrame>
  );
}
