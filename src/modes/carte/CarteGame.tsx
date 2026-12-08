"use client";
/* eslint-disable @next/next/no-img-element -- captures locales déjà à la bonne taille */

import { useEffect, useMemo, useState } from "react";
import { Countdown } from "@/components/Countdown";
import { getDayKey } from "@/lib/daily";
import { randomSample } from "@/lib/random";
import { loadJSON, saveJSON } from "@/lib/storage";
import { GameTabs, type Tab, useIsClient } from "@/modes/shared/GameTabs";
import { ReportButton } from "@/modes/shared/ReportButton";
import { buildShareText } from "@/modes/shared/share";
import { currentStreak, EMPTY_STATS, recordWin, type Stats } from "@/modes/shared/stats";
import { MapBoard } from "./MapBoard";
import {
  carteShareLines,
  dailyPlaces,
  distance,
  formatPoints,
  MAX_POINTS,
  ofName,
  type Point,
  ROUNDS,
  roundPoints,
  verdict,
} from "./score";
import type { CarteConfig, CartePlace } from "./types";

interface Props {
  universeId: string;
  universeName: string;
  config: CarteConfig;
}

interface GameState {
  placeIds: string[];
  /** Un repère validé par lieu joué. */
  guesses: Point[];
  /** Nombre de résultats déjà vus (on passe au lieu suivant en cliquant). */
  shown: number;
}

interface DailySave extends GameState {
  dayKey: string;
}

/** `wins` compte les défis du jour terminés. */
interface CarteStats extends Stats {
  best: number;
}

const EMPTY_CARTE_STATS: CarteStats = { ...EMPTY_STATS, best: 0 };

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

function newFreeGame(places: readonly CartePlace[]): GameState {
  return { placeIds: randomSample(places, ROUNDS).map((p) => p.id), guesses: [], shown: 0 };
}

function Game({ universeId, universeName, config }: Props) {
  const salt = `${universeId}:carte`;
  const dailyStorageKey = `gg:${salt}:daily`;
  const statsStorageKey = `gg:${salt}:stats`;
  const byId = useMemo(() => new Map(config.places.map((p) => [p.id, p])), [config.places]);

  const [tab, setTab] = useState<Tab>("daily");
  const [dayKey] = useState(() => getDayKey());
  const [daily, setDaily] = useState<DailySave>(() => {
    const saved = loadJSON<DailySave | null>(dailyStorageKey, null);
    if (saved && saved.dayKey === dayKey && saved.placeIds.every((id) => byId.has(id))) return saved;
    return { dayKey, placeIds: dailyPlaces(config.places, salt, dayKey).map((p) => p.id), guesses: [], shown: 0 };
  });
  const [free, setFree] = useState<GameState>(() => newFreeGame(config.places));
  const [stats, setStats] = useState<CarteStats>(() => ({ ...EMPTY_CARTE_STATS, ...loadJSON(statsStorageKey, EMPTY_CARTE_STATS) }));
  // Le repère pas encore validé, pour chaque onglet.
  const [picks, setPicks] = useState<Record<Tab, Point | null>>({ daily: null, free: null });
  const [copied, setCopied] = useState<"ok" | "error" | null>(null);

  useEffect(() => saveJSON(dailyStorageKey, daily), [dailyStorageKey, daily]);
  useEffect(() => saveJSON(statsStorageKey, stats), [statsStorageKey, stats]);

  const game = tab === "daily" ? daily : free;
  const setGame = tab === "daily" ? (f: (g: GameState) => GameState) => setDaily((d) => ({ ...d, ...f(d) })) : setFree;
  const places = game.placeIds.map((id) => byId.get(id)!);
  const points = game.guesses.map((g, i) => roundPoints(distance(g, places[i]), config.map.width));
  const total = points.reduce((a, b) => a + b, 0);
  const revealing = game.guesses.length > game.shown;
  const finished = game.shown >= places.length;
  const index = revealing ? game.guesses.length - 1 : Math.min(game.guesses.length, places.length - 1);
  const place = places[index];
  const pick = picks[tab];

  function validate() {
    if (!pick || revealing || finished) return;
    setPicks((p) => ({ ...p, [tab]: null }));
    setGame((g) => ({ ...g, guesses: [...g.guesses, pick] }));
    if (tab === "daily" && daily.guesses.length + 1 === places.length) {
      const final = total + roundPoints(distance(pick, place), config.map.width);
      setStats((s) => ({ ...recordWin(s, dayKey), best: Math.max(s.best, final) }));
    }
  }

  function next() {
    setGame((g) => ({ ...g, shown: g.guesses.length }));
  }

  async function share() {
    const text = buildShareText({
      universeName,
      modeName: "Carte",
      dayKey,
      guessCount: places.length,
      result: `${formatPoints(total)} points sur ${formatPoints(places.length * MAX_POINTS)}`,
      lines: carteShareLines(points),
      url: window.location.href,
    });
    try {
      await navigator.clipboard.writeText(text);
      setCopied("ok");
    } catch {
      setCopied("error");
    }
    setTimeout(() => setCopied(null), 2500);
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
        <Summary
          places={places}
          points={points}
          total={total}
          daily={tab === "daily"}
          stats={stats}
          dayKey={dayKey}
          copied={copied}
          onShare={share}
          onFree={() => setTab("free")}
          onNewGame={() => setFree(newFreeGame(config.places))}
        />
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
            guess={revealing ? game.guesses[index] : pick}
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
                <button
                  onClick={next}
                  className="rounded-xl bg-accent px-5 py-2 font-semibold text-page transition hover:brightness-110"
                >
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

function Summary({
  places,
  points,
  total,
  daily,
  stats,
  dayKey,
  copied,
  onShare,
  onFree,
  onNewGame,
}: {
  places: readonly CartePlace[];
  points: readonly number[];
  total: number;
  daily: boolean;
  stats: CarteStats;
  dayKey: string;
  copied: "ok" | "error" | null;
  onShare: () => void;
  onFree: () => void;
  onNewGame: () => void;
}) {
  const max = places.length * MAX_POINTS;
  return (
    <section className="cell-reveal rounded-2xl border border-correct/50 bg-correct/10 p-5 text-center sm:p-6">
      <p className="text-sm text-muted">Score final</p>
      <p className="font-display text-4xl font-bold text-fg tabular-nums">
        {formatPoints(total)} <span className="text-xl font-semibold text-muted">/ {formatPoints(max)}</span>
      </p>

      <ol className="mx-auto mt-5 grid max-w-2xl grid-cols-5 gap-2">
        {places.map((place, i) => (
          <li key={place.id} className="overflow-hidden rounded-xl border border-line bg-page/60">
            <img src={place.picture} alt="" loading="lazy" className="aspect-video w-full object-cover" />
            <p className="px-1 py-1.5 text-xs font-semibold text-fg tabular-nums sm:text-sm">{formatPoints(points[i])}</p>
          </li>
        ))}
      </ol>

      {daily ? (
        <>
          <dl className="mx-auto mt-5 grid max-w-sm grid-cols-3 gap-2">
            {(
              [
                ["Série", currentStreak(stats, dayKey)],
                ["Record", formatPoints(stats.best)],
                ["Parties", stats.wins],
              ] as const
            ).map(([k, v]) => (
              <div key={k} className="flex flex-col-reverse rounded-xl bg-page/60 p-3">
                <dt className="text-xs text-muted">{k}</dt>
                <dd className="font-display text-2xl font-semibold text-fg tabular-nums">{v}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <button onClick={onShare} className="rounded-xl bg-accent px-5 py-2.5 font-semibold text-page transition hover:brightness-110">
              {copied === "ok" ? "Copié !" : copied === "error" ? "Copie impossible" : "Partager mon résultat"}
            </button>
            <button
              onClick={onFree}
              className="rounded-xl border border-line bg-card px-5 py-2.5 font-semibold text-fg transition hover:border-accent"
            >
              Jouer en illimité
            </button>
          </div>
          <p className="mt-4 text-sm text-muted">
            <Countdown />
          </p>
        </>
      ) : (
        <button onClick={onNewGame} className="mt-5 rounded-xl bg-accent px-5 py-2.5 font-semibold text-page transition hover:brightness-110">
          Nouvelle partie
        </button>
      )}
    </section>
  );
}
