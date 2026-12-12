"use client";
/* eslint-disable @next/next/no-img-element -- captures locales déjà à la bonne taille */

import { useEffect, useEffectEvent, useMemo, useState } from "react";
import { loadJSON, saveJSON } from "@/lib/storage";
import { GameTabs, type Tab, useIsClient } from "@/modes/shared/GameTabs";
import { ReportButton } from "@/modes/shared/ReportButton";
import { useSeries } from "@/modes/shared/series";
import { SeriesEnd } from "@/modes/shared/SeriesEnd";
import { buildShareText } from "@/modes/shared/share";
import { useCopy } from "@/modes/shared/useCopy";
import { Countdown, useDeadline } from "./Countdown";
import { MapBoard } from "./MapBoard";
import {
  type CarteGuess,
  carteShareLines,
  type CarteVariant,
  carteVariants,
  formatPoints,
  guessPoints,
  MAX_POINTS,
  type MapPlace,
  ofName,
  ofNames,
  ROUND_SECONDS,
  ROUNDS,
  verdict,
} from "./score";
import type { CarteConfig } from "./types";

interface Props {
  universeId: string;
  universeName: string;
  config: CarteConfig;
}

export function CarteGame(props: Props) {
  return useIsClient() ? <Chooser {...props} /> : <Skeleton />;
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

/** Le choix de la carte (gardé d'une visite à l'autre) ; chaque choix a sa partie. */
function Chooser({ universeId, universeName, config }: Props) {
  const variants = useMemo(() => carteVariants(config), [config]);
  const storageKey = `gg:${universeId}:carte:variant`;
  const [chosen, setChosen] = useState(() => loadJSON<string>(storageKey, variants[0].id));
  const [tab, setTab] = useState<Tab>("daily");
  const variant = variants.find((v) => v.id === chosen) ?? variants[0];

  useEffect(() => saveJSON(storageKey, variant.id), [storageKey, variant.id]);

  return (
    <Game
      key={variant.id}
      universeId={universeId}
      universeName={universeName}
      variant={variant}
      variants={variants}
      initialTab={tab}
      onVariant={(id, currentTab) => {
        setTab(currentTab);
        setChosen(id);
      }}
    />
  );
}

interface GameProps {
  universeId: string;
  universeName: string;
  variant: CarteVariant;
  variants: readonly CarteVariant[];
  initialTab: Tab;
  onVariant: (id: string, tab: Tab) => void;
}

function Game({ universeId, universeName, variant, variants, initialTab, onVariant }: GameProps) {
  const salt = `${universeId}:carte:${variant.id}`;
  const series = useSeries<MapPlace, CarteGuess | null>({
    salt,
    items: variant.places,
    count: ROUNDS,
    score: (place, guess) => guessPoints(place, guess, variant.maps),
    initialTab,
  });
  const { tab, setTab, dayKey, list: places, answers: guesses, points, total, revealing, finished, index, item: place } = series;
  const mixed = variant.maps.length > 1;
  const mapOf = (id: string) => variant.maps.find((m) => m.id === id) ?? variant.maps[0];

  // Le repère pas encore validé, pour chaque onglet.
  const [picks, setPicks] = useState<Record<Tab, CarteGuess | null>>({ daily: null, free: null });
  const pick = picks[tab];
  // La carte affichée pendant qu'on cherche (on peut passer de l'une à l'autre quand elles sont mélangées).
  const [viewedId, setViewedId] = useState(variant.maps[0].id);
  const [copied, copy] = useCopy();

  // Le temps limité du lieu en cours (celui du défi du jour survit au rechargement de la page).
  const round = finished || revealing ? null : `${salt}:${tab === "daily" ? dayKey : places.map((p) => p.id).join(",")}:${index}`;
  const deadline = useDeadline(round, tab === "daily" ? `gg:${salt}:timer` : null, ROUND_SECONDS);

  function submit(guess: CarteGuess | null) {
    setPicks((p) => ({ ...p, [tab]: null }));
    series.answer(guess);
  }

  // Temps écoulé : on valide le repère posé, s'il y en a un.
  const expire = useEffectEvent(() => submit(pick));
  useEffect(() => {
    if (deadline === null) return;
    const id = window.setTimeout(() => expire(), Math.max(0, deadline - Date.now()));
    return () => window.clearTimeout(id);
  }, [deadline]);

  function share() {
    return copy(
      buildShareText({
        universeName,
        modeName: variants.length > 1 ? `Carte (${variant.label})` : "Carte",
        dayKey,
        guessCount: places.length,
        result: `${formatPoints(total)} points sur ${formatPoints(places.length * MAX_POINTS)}`,
        lines: carteShareLines(points),
        url: window.location.href,
      }),
    );
  }

  const names = variant.maps.map((m) => m.name);
  const guess = revealing ? guesses[index] : pick;
  // Pendant le résultat, la carte de la bonne réponse.
  const board = revealing ? mapOf(place.map) : mapOf(viewedId);
  const wrongMap = revealing && guess !== null && guess.map !== place.map;

  return (
    <div className="space-y-6">
      <div className="flex flex-col items-center gap-3">
        <GameTabs tab={tab} onChange={setTab} />
        {variants.length > 1 && (
          <div role="radiogroup" aria-label="Carte" className="flex flex-wrap justify-center gap-1.5">
            {variants.map((v) => (
              <button
                key={v.id}
                role="radio"
                aria-checked={v.id === variant.id}
                onClick={() => v.id !== variant.id && onVariant(v.id, tab)}
                className={`rounded-full border px-4 py-1.5 text-sm font-semibold transition ${
                  v.id === variant.id ? "border-accent bg-accent/15 text-fg" : "border-line text-muted hover:border-accent/60 hover:text-fg"
                }`}
              >
                {v.label}
              </button>
            ))}
          </div>
        )}
      </div>

      <p className="text-center text-muted">
        {tab === "daily"
          ? `${ROUNDS} captures d'écran ${ofNames(names)}, les mêmes pour tout le monde aujourd'hui. Retrouve où elles ont été prises, en ${ROUND_SECONDS} secondes chacune !`
          : `${ROUNDS} captures au hasard parmi ${variant.places.length}, ${ROUND_SECONDS} secondes chacune, autant de parties que tu veux.`}
        {mixed && " Il faut aussi trouver la bonne carte."}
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
                {mixed && <p className="-mt-1 truncate px-1 pb-1.5 text-[0.65rem] text-muted sm:text-xs">{mapOf(p.map).name}</p>}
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
          <div className="space-y-2">
            <div className="flex items-baseline justify-between px-1 text-sm text-muted">
              <span>
                Lieu <span className="font-semibold text-fg">{index + 1}</span> / {places.length}
              </span>
              <span>
                <span className="font-semibold text-fg tabular-nums">{formatPoints(total)}</span> points
              </span>
            </div>
            {deadline !== null && <Countdown key={round} deadline={deadline} seconds={ROUND_SECONDS} />}
          </div>

          <Screenshot key={place.id} src={place.picture} />

          {mixed && !revealing && (
            <div className="flex flex-wrap items-center justify-center gap-2 text-sm">
              <span className="text-muted">Carte :</span>
              <div role="tablist" aria-label="Carte affichée" className="flex rounded-full border border-line bg-card p-1">
                {variant.maps.map((m) => (
                  <button
                    key={m.id}
                    role="tab"
                    aria-selected={viewedId === m.id}
                    onClick={() => setViewedId(m.id)}
                    className={`rounded-full px-4 py-1.5 font-semibold transition ${viewedId === m.id ? "bg-accent text-page" : "text-muted hover:text-fg"}`}
                  >
                    {m.name}
                    {pick?.map === m.id && <span aria-label="(ton repère)"> 📍</span>}
                  </button>
                ))}
              </div>
            </div>
          )}

          <MapBoard
            key={board.id}
            map={board}
            guess={guess && guess.map === board.id ? guess : null}
            answer={revealing ? place : null}
            onPick={revealing ? null : (p) => setPicks((all) => ({ ...all, [tab]: { ...p, map: board.id } }))}
            label={revealing ? `Carte ${ofName(board.name)} : ton repère et la bonne réponse` : `Carte ${ofName(board.name)} : clique pour placer ton repère`}
          >
            {revealing ? (
              <div className="cell-reveal flex flex-wrap items-center justify-center gap-x-4 gap-y-2 rounded-2xl border border-line bg-card/95 px-4 py-3 text-center shadow-lg backdrop-blur">
                <p>
                  <span className="font-display text-lg font-semibold text-fg">
                    {guess === null ? "Temps écoulé !" : wrongMap ? `Mauvaise carte : c'était à ${board.name} !` : verdict(points[index])}
                  </span>{" "}
                  <span className="text-accent tabular-nums">+{formatPoints(points[index])} points</span>
                </p>
                <button onClick={series.next} className="rounded-xl bg-accent px-5 py-2 font-semibold text-page transition hover:brightness-110">
                  {index + 1 < places.length ? "Lieu suivant" : "Voir mon score"}
                </button>
              </div>
            ) : (
              <button
                onClick={() => submit(pick)}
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
