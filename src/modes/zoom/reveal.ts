/**
 * Ce que montre le mode Zoom selon le nombre d'essais ratés : un gros plan
 * pixelisé sur une partie de l'image, qui dézoome et se dépixelise à chaque
 * essai, jusqu'à l'image entière.
 *
 * Ce fichier n'importe rien : le script d'import s'en sert aussi pour choisir
 * le point de zoom (il doit tomber sur le personnage au zoom maximum).
 */

export interface View {
  /** 1 = image entière ; 5 = on voit 1/5 du côté de l'image. */
  zoom: number;
  /** Nombre de gros pixels sur la largeur du cadre ; null = net. */
  pixels: number | null;
}

export const STEPS: readonly View[] = [
  { zoom: 5, pixels: 20 },
  { zoom: 4.1, pixels: 28 },
  { zoom: 3.4, pixels: 38 },
  { zoom: 2.8, pixels: 52 },
  { zoom: 2.3, pixels: 72 },
  { zoom: 1.9, pixels: null },
  { zoom: 1.55, pixels: null },
  { zoom: 1.25, pixels: null },
];

export const FULL_VIEW: View = { zoom: 1, pixels: null };
export const MAX_ZOOM = STEPS[0].zoom;

/** Marge autour de l'image entière (5 % de chaque côté). */
const MARGIN = 1.1;

export function viewFor(misses: number): View {
  return STEPS[misses] ?? FULL_VIEW;
}

/** Côté du cadre visible, en pixels de l'image (de côté le plus long `longSide`). */
export function viewSide(longSide: number, zoom: number): number {
  return (longSide * MARGIN) / zoom;
}

/**
 * Centre du cadre, en pixels de l'image : sur le point de zoom au zoom maximum,
 * puis il glisse vers le centre de l'image en dézoomant.
 */
export function viewCenter(width: number, height: number, focus: { x: number; y: number }, zoom: number) {
  const t = Math.min(1, Math.max(0, (zoom - 1) / (MAX_ZOOM - 1)));
  return {
    x: width / 2 + (focus.x * width - width / 2) * t,
    y: height / 2 + (focus.y * height - height / 2) * t,
  };
}

/**
 * En illimité : un dernier essai une fois l'image entière visible, puis la partie est perdue
 * (et la réponse donnée). C'est le nombre d'essais ratés qui fait perdre.
 */
export const FREE_MISSES = STEPS.length + 1;

/** Défi du jour : les indices arrivent une fois l'image entière visible, puis un tous les deux essais ratés. */
export const FIRST_HINT_AT = STEPS.length + 1;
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
export function zoomShareLines(guessCount: number, won: boolean): string[] {
  const squares = [...Array(Math.max(0, guessCount - (won ? 1 : 0))).fill("🟥"), ...(won ? ["🟩"] : [])];
  const lines: string[] = [];
  for (let i = 0; i < squares.length; i += 10) lines.push(squares.slice(i, i + 10).join(""));
  return lines;
}
