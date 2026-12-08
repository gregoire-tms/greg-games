/**
 * Résolution de la silhouette (en « gros pixels » sur son plus grand côté)
 * selon le nombre d'essais ratés. Après la dernière étape, elle est nette.
 */
export const PIXEL_STEPS = [12, 18, 28, 44, 70] as const;

/** null = silhouette nette. */
export function pixelsFor(misses: number): number | null {
  return misses < PIXEL_STEPS.length ? PIXEL_STEPS[misses] : null;
}

/** Les indices arrivent une fois la silhouette nette, puis un tous les deux essais ratés. */
export const FIRST_HINT_AT = PIXEL_STEPS.length + 1;
export const HINT_EVERY = 2;

/** Nombre d'essais ratés qu'il faut pour débloquer l'indice n° `index` (à partir de 0). */
export function missesForHint(index: number): number {
  return FIRST_HINT_AT + index * HINT_EVERY;
}

/** Nombre d'indices débloqués. */
export function hintsUnlocked(misses: number): number {
  return misses < FIRST_HINT_AT ? 0 : Math.floor((misses - FIRST_HINT_AT) / HINT_EVERY) + 1;
}

/** Le partage : un carré rouge par essai raté, vert pour le bon, 10 par ligne. */
export function silhouetteShareLines(guessCount: number, won: boolean): string[] {
  const squares = [...Array(Math.max(0, guessCount - (won ? 1 : 0))).fill("🟥"), ...(won ? ["🟩"] : [])];
  const lines: string[] = [];
  for (let i = 0; i < squares.length; i += 10) lines.push(squares.slice(i, i + 10).join(""));
  return lines;
}
