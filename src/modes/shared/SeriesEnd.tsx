"use client";

import { Countdown } from "@/components/Countdown";
import type { SeriesStats } from "./series";
import { currentStreak } from "./stats";

/** Bas du résultat final d'une série : stats, partage, illimité (ou nouvelle partie). */
export function SeriesEnd({
  daily,
  stats,
  dayKey,
  formatBest = String,
  copied,
  onShare,
  onFree,
  onNewGame,
}: {
  daily: boolean;
  stats: SeriesStats;
  dayKey: string;
  formatBest?: (best: number) => string;
  copied: "ok" | "error" | null;
  onShare: () => void;
  onFree: () => void;
  onNewGame: () => void;
}) {
  if (!daily) {
    return (
      <button onClick={onNewGame} className="mt-5 rounded-xl bg-accent px-5 py-2.5 font-semibold text-page transition hover:brightness-110">
        Nouvelle partie
      </button>
    );
  }
  return (
    <>
      <dl className="mx-auto mt-5 grid max-w-sm grid-cols-3 gap-2">
        {(
          [
            ["Série", currentStreak(stats, dayKey)],
            ["Record", formatBest(stats.best)],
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
  );
}
