/**
 * Ce que montre le mode Citation selon le nombre d'essais ratés : une réplique
 * au départ, une autre tous les 3 essais ratés (3 au plus), puis des indices
 * (dès l'essai raté qui suit la dernière réplique : tout de suite s'il n'y en
 * a qu'une, comme une description de carte).
 */
import { hashString, seededShuffle } from "@/lib/daily";

export const MAX_QUOTES = 3;
export const QUOTE_EVERY = 3;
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

/** Nombre d'essais ratés qu'il faut pour le premier indice, selon le nombre de répliques de la partie. */
export function firstHintAt(quoteCount: number): number {
  return missesForQuote(Math.max(1, Math.min(quoteCount, MAX_QUOTES)) - 1) + 1;
}

/** Nombre d'essais ratés qu'il faut pour débloquer l'indice n° `index` (à partir de 0). */
export function missesForHint(index: number, quoteCount: number): number {
  return firstHintAt(quoteCount) + index * HINT_EVERY;
}

export function hintsUnlocked(misses: number, quoteCount: number): number {
  const first = firstHintAt(quoteCount);
  return misses < first ? 0 : Math.floor((misses - first) / HINT_EVERY) + 1;
}

/** Guillemets français avec espaces insécables. */
export function quoted(text: string): string {
  return `« ${text} »`;
}
