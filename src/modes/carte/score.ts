/**
 * Règles du mode Carte : tirage des lieux, points selon la distance, partage.
 * Rien ici ne lit la date ni le hasard : c'est l'appelant qui les fournit.
 */
import { dayNumber, hashString, seededShuffle } from "@/lib/daily";

/** Lieux par partie. */
export const ROUNDS = 5;
export const MAX_POINTS = 5000;

/** Distance en dessous de laquelle c'est le maximum de points (en part de la largeur de la carte). */
const PERFECT = 0.01;
/** Vitesse à laquelle les points baissent avec la distance. */
const DECAY = 6;

export interface Point {
  x: number;
  y: number;
}

export function distance(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/** Points d'un lieu : 5000 pile dessus, puis de moins en moins en s'éloignant. */
export function roundPoints(dist: number, mapWidth: number): number {
  const d = dist / mapWidth;
  if (d <= PERFECT) return MAX_POINTS;
  return Math.round(MAX_POINTS * Math.exp(-DECAY * (d - PERFECT)));
}

export function verdict(points: number): string {
  if (points >= MAX_POINTS) return "Pile au bon endroit !";
  if (points >= 4000) return "Tout près !";
  if (points >= 2000) return "Dans le coin.";
  if (points >= 600) return "Un peu loin…";
  return "Très loin !";
}

/**
 * Les lieux du défi du jour. Les jours sont groupés en cycles : aucun lieu ne
 * revient avant que tous soient passés.
 */
export function dailyPlaces<T>(items: readonly T[], salt: string, dayKey: string, count = ROUNDS): T[] {
  const perCycle = Math.max(1, Math.floor(items.length / count));
  const day = dayNumber(dayKey);
  const cycle = Math.floor(day / perCycle);
  const position = ((day % perCycle) + perCycle) % perCycle;
  const order = seededShuffle(
    items.map((_, i) => i),
    hashString(`${salt}:${cycle}`),
  );
  return order.slice(position * count, position * count + count).map((i) => items[i]);
}

/** Un carré par lieu selon les points, puis le total. */
export function carteShareLines(points: readonly number[]): string[] {
  const square = (p: number) => (p >= 4000 ? "🟩" : p >= 2000 ? "🟨" : p >= 600 ? "🟧" : "🟥");
  return [points.map(square).join("")];
}

/** « de Hallownest » → « d’Hallownest ». */
export function ofName(name: string): string {
  return /^[aeiouyhàâäéèêëîïôöûüù]/i.test(name) ? `d’${name}` : `de ${name}`;
}

export function formatPoints(points: number): string {
  return points.toLocaleString("fr-FR");
}
