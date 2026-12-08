"use client";
/* eslint-disable @next/next/no-img-element -- captures locales déjà à la bonne taille */

import { useEffect, useState } from "react";
import { GameTabs, useIsClient } from "@/modes/shared/GameTabs";
import { ReportButton } from "@/modes/shared/ReportButton";
import { useSeries } from "@/modes/shared/series";
import { SeriesEnd } from "@/modes/shared/SeriesEnd";
import { buildShareText } from "@/modes/shared/share";
import { useCopy } from "@/modes/shared/useCopy";
import { MapBoard } from "./MapBoard";
import { carteShareLines, distance, formatPoints, MAX_POINTS, ofName, type Point, ROUNDS, roundPoints, verdict } from "./score";
import type { CarteConfig } from "./types";

interface Props {
  universeId: string;
  universeName: string;
  config: CarteConfig;
}

export function CarteGame(props: Props) {
  return useIsClient() ? <Game {...props} /> : <Skeleton />;
}

function Skeleton() {
  return (
    <div className="space-y-6" aria-busy>
      <div className="mx-auto h-11 w-72 animate-pulse rounded-full bg-card" />
      <div className="mx-auto aspect-video w-full max-w-2xl animate-pulse rounded-2xl bg-card" />
      <div className="h-72 animate-pulse rounded-2xl bg-card" />
    </div>
  );
}

function Game({ universeId, universeName, config }: Props) {
  const series = useSeries<(typeof config.places)[number], Point>({
    salt: `${universeId}:carte`,
    items: config.places,
    count: ROUNDS,
    score: (place, guess) => roundPoints(distance(guess, place), config.map.width),
  });
  const { tab, setTab, dayKey, list: places, answers: guesses, points, total, revealing, finished, index, item: place } = series;
  // Le repère pas encore validé, pour chaque onglet.
  const [picks, setPicks] = useState<Record<typeof tab, Point | null>>({ daily: null, free: null });
  const pick = picks[tab];
  const [copied, copy] = useCopy();

  function validate() {
    if (!pick) return;
    setPicks((p) => ({ ...p, [tab]: null }));
    series.answer(pick);
  }

  function share() {
    return copy(
      buildShareText({
        universeName,
        modeName: "Carte",
        dayKey,
        guessCount: places.length,
        result: `${formatPoints(total)} points sur ${formatPoints(places.length * MAX_POINTS)}`,
        lines: carteShareLines(points),
        url: window.location.href,
      }),
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-center">
        <GameTabs tab={tab} onChange={setTab} />
      </div>

      <p className="text-center text-muted">
        {tab === "daily"
          ? `${ROUNDS} captures d'écran ${ofName(config.name)}, les mêmes pour tout le monde aujourd'hui. Retrouve où elles ont été prises !`
          : `${ROUNDS} captures au hasard parmi ${config.places.length}, autant de parties que tu veux.`}
      </p>

      {finished ? (
        <section className="cell-reveal rounded-2xl border border-correct/50 bg-correct/10 p-5 text-center sm:p-6">
          <p className="text-sm text-muted">Score final</p>
          <p className="font-display text-4xl font-bold text-fg tabular-nums">
            {formatPoints(total)} <span className="text-xl font-semibold text-muted">/ {formatPoints(places.length * MAX_POINTS)}</span>
          </p>
          <ol className="mx-auto mt-5 grid max-w-2xl grid-cols-5 gap-2">
            {places.map((p, i) => (
              <li key={p.id} className="overflow-hidden rounded-xl border border-line bg-page/60">
                <img src={p.picture} alt="" loading="lazy" className="aspect-video w-full object-cover" />
                <p className="px-1 py-1.5 text-xs font-semibold text-fg tabular-nums sm:text-sm">{formatPoints(points[i])}</p>
              </li>
            ))}
          </ol>
          <SeriesEnd
            daily={tab === "daily"}
            stats={series.stats}
            dayKey={dayKey}
            formatBest={formatPoints}
            copied={copied}
            onShare={share}
            onFree={() => setTab("free")}
            onNewGame={series.newFreeGame}
          />
        </section>
      ) : (
        <>
          <div className="flex items-baseline justify-between px-1 text-sm text-muted">
            <span>
              Lieu <span className="font-semibold text-fg">{index + 1}</span> / {places.length}
            </span>
            <span>
              <span className="font-semibold text-fg tabular-nums">{formatPoints(total)}</span> points
            </span>
          </div>

          <Screenshot key={place.id} src={place.picture} />

          <MapBoard
            map={config.map}
            guess={revealing ? guesses[index] : pick}
            answer={revealing ? place : null}
            onPick={revealing ? null : (p) => setPicks((all) => ({ ...all, [tab]: p }))}
            label={revealing ? "Carte : ton repère et la bonne réponse" : "Carte : clique pour placer ton repère"}
          >
            {revealing ? (
              <div className="cell-reveal flex flex-wrap items-center justify-center gap-x-4 gap-y-2 rounded-2xl border border-line bg-card/95 px-4 py-3 text-center shadow-lg backdrop-blur">
                <p>
                  <span className="font-display text-lg font-semibold text-fg">{verdict(points[index])}</span>{" "}
                  <span className="text-accent tabular-nums">+{formatPoints(points[index])} points</span>
                </p>
                <button onClick={series.next} className="rounded-xl bg-accent px-5 py-2 font-semibold text-page transition hover:brightness-110">
                  {index + 1 < places.length ? "Lieu suivant" : "Voir mon score"}
                </button>
              </div>
            ) : (
              <button
                onClick={validate}
                disabled={!pick}
                className="rounded-xl bg-accent px-6 py-2.5 font-semibold text-page shadow-lg transition hover:brightness-110 disabled:cursor-not-allowed disabled:bg-card disabled:text-muted disabled:brightness-100"
              >
                {pick ? "Valider" : "Clique sur la carte"}
              </button>
            )}
          </MapBoard>

          {revealing && <ReportButton context={`${universeName} · Carte · lieu ${place.id}`} />}
          {revealing && place.credit && (
            <p className="text-center text-xs text-muted">
              Capture :{" "}
              <a href={place.credit.url} target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-fg">
                {place.credit.label}
              </a>
            </p>
          )}
        </>
      )}
    </div>
  );
}

/** La capture du lieu ; un clic l'affiche en plein écran. */
function Screenshot({ src }: { src: string }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="group relative mx-auto block aspect-video w-full max-w-[min(42rem,75vh)] overflow-hidden rounded-2xl border border-line bg-black"
        aria-label="Agrandir la capture d'écran"
      >
        <img src={src} alt="Capture d'écran du lieu à retrouver" className="h-full w-full object-cover" />
        <span className="absolute right-2 bottom-2 rounded-lg bg-black/60 px-2 py-1 text-xs text-white/80 opacity-80 transition group-hover:opacity-100">
          ⤢ Agrandir
        </span>
      </button>
      {open && (
        <div
          role="dialog"
          aria-modal
          aria-label="Capture d'écran en grand"
          onClick={() => setOpen(false)}
          className="fixed inset-0 z-50 grid cursor-zoom-out place-items-center bg-black/90 p-2"
        >
          <img src={src} alt="Capture d'écran du lieu à retrouver" className="max-h-full max-w-full rounded-lg" />
        </div>
      )}
    </>
  );
}
