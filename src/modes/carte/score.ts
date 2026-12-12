/**
 * Règles du mode Carte : choix des cartes, tirage des lieux, points selon la
 * distance, partage. Rien ici ne lit la date ni le hasard : c'est l'appelant
 * qui les fournit.
 */
import { pickDailySet } from "@/lib/daily";
import type { CarteConfig, CarteMap, CartePlace } from "./types";

/** Lieux par partie. */
export const ROUNDS = 5;
export const MAX_POINTS = 5000;
/** Temps pour placer son repère sur chaque lieu. */
export const ROUND_SECONDS = 60;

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

/** Un lieu, avec la carte où il se trouve. */
export interface MapPlace extends CartePlace {
  map: string;
}

/** Le repère du joueur : sur quelle carte, et où. */
export interface CarteGuess extends Point {
  map: string;
}

/** Une façon de jouer : une seule carte, ou toutes mélangées. */
export interface CarteVariant {
  /** Stable : sert au défi du jour et aux sauvegardes. */
  id: string;
  label: string;
  maps: readonly CarteMap[];
  places: readonly MapPlace[];
}

/** Chaque carte seule puis, s'il y en a plusieurs, « Les deux » (ou « Toutes »). */
export function carteVariants(config: CarteConfig): CarteVariant[] {
  const of = (maps: readonly CarteMap[]) => maps.flatMap((m) => m.places.map((p) => ({ ...p, map: m.id })));
  const single = config.maps.map((m) => ({ id: m.id, label: m.label, maps: [m], places: of([m]) }));
  if (config.maps.length < 2) return single;
  return [...single, { id: "mix", label: config.maps.length === 2 ? "Les deux" : "Toutes", maps: config.maps, places: of(config.maps) }];
}

/**
 * Points d'un repère : rien si le temps est écoulé sans repère ou s'il est sur
 * la mauvaise carte, sinon selon la distance.
 */
export function guessPoints(place: MapPlace, guess: CarteGuess | null, maps: readonly CarteMap[]): number {
  const map = maps.find((m) => m.id === place.map);
  if (!guess || !map || guess.map !== place.map) return 0;
  return roundPoints(distance(guess, place), map.width);
}

/** « d’Hallownest », « de Pharloom », « d’Hallownest et de Pharloom ». */
export function ofNames(names: readonly string[]): string {
  const parts = names.map(ofName);
  return parts.length < 2 ? (parts[0] ?? "") : `${parts.slice(0, -1).join(", ")} et ${parts.at(-1)}`;
}

export function verdict(points: number): string {
  if (points >= MAX_POINTS) return "Pile au bon endroit !";
  if (points >= 4000) return "Tout près !";
  if (points >= 2000) return "Dans le coin.";
  if (points >= 600) return "Un peu loin…";
  return "Très loin !";
}

/** Les lieux du défi du jour (aucun ne revient avant que tous soient passés). */
export function dailyPlaces<T>(items: readonly T[], salt: string, dayKey: string, count = ROUNDS): T[] {
  return pickDailySet(items, salt, dayKey, count);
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
