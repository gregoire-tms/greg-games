import raw from "./cards.json";
import type { Target } from "./overrides";

/** Une carte telle que l'écrit `npm run wiki:clash-royale` (voir scripts/clash-royale.ts). */
export interface Card {
  id: string;
  wiki: string;
  name: { en: string; fr: string | null };
  /** Description officielle dans le jeu, en français (mode Description). */
  description: string | null;
  cost: number | null;
  /** En anglais, comme sur le wiki : Common, Rare, Epic, Legendary, Champion. */
  rarity: string;
  /** Troop, Spell ou Building. */
  type: string;
  /** 0 = Camp d'entraînement. */
  arena: number | null;
  arenaName: string | null;
  year: number | null;
  target: Target | null;
  evolution: boolean;
  image: string | null;
  closeup: { src: string; focus: { x: number; y: number } } | null;
}

export const CARDS = raw as Card[];
