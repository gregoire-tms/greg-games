"use client";

import { useSyncExternalStore } from "react";
import { loadJSON, saveJSON } from "@/lib/storage";

/*
 * Le temps limité de chaque lieu du mode Carte. L'échéance d'un lieu est fixée
 * la première fois qu'on le montre ; celle du défi du jour est sauvegardée,
 * pour que recharger la page ne redonne pas du temps.
 */

const deadlines = new Map<string, number>();

/** L'échéance du lieu `round` (créée à la première lecture). */
function deadlineOf(round: string, storageKey: string | null, seconds: number): number {
  let at = deadlines.get(round);
  if (at === undefined) {
    const saved = storageKey ? loadJSON<{ round?: unknown; at?: unknown } | null>(storageKey, null) : null;
    at = saved?.round === round && typeof saved.at === "number" ? saved.at : Date.now() + seconds * 1000;
    deadlines.set(round, at);
    if (storageKey) saveJSON(storageKey, { round, at });
  }
  return at;
}

const noopSubscribe = () => () => {};

/**
 * L'échéance (en millisecondes depuis 1970) du lieu `round`, ou null s'il n'y
 * a pas de lieu en cours (résultat affiché, partie finie).
 */
export function useDeadline(round: string | null, storageKey: string | null, seconds: number): number | null {
  return useSyncExternalStore(
    noopSubscribe,
    () => (round === null ? null : deadlineOf(round, storageKey, seconds)),
    () => null,
  );
}

// L'heure, partagée par les barres affichées et mise à jour cinq fois par seconde.
const STEP = 200;
let now = 0;
let timer: number | null = null;
const listeners = new Set<() => void>();

function subscribeClock(onTick: () => void) {
  listeners.add(onTick);
  if (timer === null) {
    now = Date.now();
    timer = window.setInterval(() => {
      now = Date.now();
      for (const listener of listeners) listener();
    }, STEP);
  }
  return () => {
    listeners.delete(onTick);
    if (listeners.size === 0 && timer !== null) {
      window.clearInterval(timer);
      timer = null;
    }
  };
}

/** Avant le premier abonnement, l'heure arrondie (deux lectures de suite donnent la même valeur). */
function clockSnapshot(): number {
  if (timer === null) now = Math.floor(Date.now() / STEP) * STEP;
  return now;
}

function useClock(): number {
  return useSyncExternalStore(subscribeClock, clockSnapshot, () => 0);
}

/** La barre de temps d'un lieu : elle se vide jusqu'à l'échéance. */
export function Countdown({ deadline, seconds }: { deadline: number; seconds: number }) {
  const clock = useClock();
  const left = Math.max(0, deadline - clock);
  const ratio = Math.min(1, left / (seconds * 1000));
  const shown = Math.min(seconds, Math.ceil(left / 1000));
  // Orange passé le premier tiers du temps, rouge au dernier tiers.
  const urgent = ratio <= 1 / 3;
  const tone = urgent ? "bg-wrong" : ratio <= 2 / 3 ? "bg-partial" : "bg-accent";
  return (
    <div className="flex items-center gap-3 px-1" role="timer" aria-label="Temps restant">
      <div className="h-2.5 flex-1 overflow-hidden rounded-full border border-line bg-card">
        <div
          className={`h-full w-full origin-left rounded-full transition-[transform,background-color] duration-200 ease-linear ${tone}`}
          style={{ transform: `scaleX(${ratio})` }}
        />
      </div>
      <span className={`w-11 text-right text-sm font-semibold tabular-nums ${urgent ? "text-wrong" : "text-fg"}`}>{shown} s</span>
    </div>
  );
}
