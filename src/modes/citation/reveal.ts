/**
 * Ce que montre le mode Citation selon le nombre d'essais ratés : une réplique
 * au départ, une autre tous les 3 essais ratés (3 au plus), puis des indices.
 */
import { hashString, seededShuffle } from "@/lib/daily";

export const MAX_QUOTES = 3;
export const QUOTE_EVERY = 3;
export const FIRST_HINT_AT = 7;
export const HINT_EVERY = 2;

/** Les répliques de la partie, dans l'ordre où elles apparaissent (toujours les mêmes pour une graine donnée). */
export function pickQuotes(quotes: readonly string[], seed: string, targetId: string): string[] {
  return seededShuffle(quotes, hashString(`${seed}:${targetId}`)).slice(0, MAX_QUOTES);
}

/** Nombre d'essais ratés qu'il faut pour voir la réplique n° `index` (à partir de 0). */
export function missesForQuote(index: number): number {
  return index * QUOTE_EVERY;
}

export function quotesShown(misses: number, available: number): number {
  return Math.min(available, MAX_QUOTES, Math.floor(misses / QUOTE_EVERY) + 1);
}

/** Nombre d'essais ratés qu'il faut pour débloquer l'indice n° `index` (à partir de 0). */
export function missesForHint(index: number): number {
  return FIRST_HINT_AT + index * HINT_EVERY;
}

export function hintsUnlocked(misses: number): number {
  return misses < FIRST_HINT_AT ? 0 : Math.floor((misses - FIRST_HINT_AT) / HINT_EVERY) + 1;
}

/** Guillemets français avec espaces insécables. */
export function quoted(text: string): string {
  return `« ${text} »`;
}
