import { shiftDayKey } from "@/lib/daily";

export interface Stats {
  wins: number;
  streak: number;
  maxStreak: number;
  lastWinDay: string | null;
}

export const EMPTY_STATS: Stats = { wins: 0, streak: 0, maxStreak: 0, lastWinDay: null };

/** Enregistre la victoire du jour (une seule fois par jour). */
export function recordWin(stats: Stats, dayKey: string): Stats {
  if (stats.lastWinDay === dayKey) return stats;
  const streak = stats.lastWinDay === shiftDayKey(dayKey, -1) ? stats.streak + 1 : 1;
  return {
    wins: stats.wins + 1,
    streak,
    maxStreak: Math.max(stats.maxStreak, streak),
    lastWinDay: dayKey,
  };
}

/** La série en cours : elle tombe à 0 si le joueur a raté un jour. */
export function currentStreak(stats: Stats, dayKey: string): number {
  if (stats.lastWinDay === dayKey || stats.lastWinDay === shiftDayKey(dayKey, -1)) return stats.streak;
  return 0;
}
