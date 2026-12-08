import nevrons from "./nevrons.json";
import pictos from "./pictos.json";

/*
 * Données de Clair Obscur : Expedition 33, générées par
 * `npm run wiki:clair-obscur` (ne pas modifier les JSON à la main ; les
 * corrections vont dans overrides.ts).
 */

export const ELEMENTS = ["Physique", "Feu", "Glace", "Foudre", "Terre", "Clair", "Obscur", "Néant"] as const;
export type Element = (typeof ELEMENTS)[number];

export interface Nevron {
  /** Stable : sert au défi du jour et aux sauvegardes. */
  id: string;
  /** Titre de la page sur le wiki anglais. */
  wiki: string;
  name: string;
  type: "Nevron" | "Boss" | "Boss optionnel";
  weaknesses: Element[];
  /** Résiste, annule ou absorbe. */
  resistances: Element[];
  absorbs: Element[];
  /** Zones où on le combat (noms français). */
  zones: string[];
  /** PV au niveau le plus bas où on le combat. */
  hp: number | null;
}

export interface Picto {
  id: string;
  /** Titre de la page sur le wiki français. */
  wiki: string;
  name: string;
  /** Nom dans la version anglaise du jeu. */
  english: string | null;
  effect: string;
  /** Zone où on le trouve (nom français). */
  zone: string | null;
  /** Où exactement, tel que l'écrit le wiki. */
  location: string | null;
  /** Statistiques augmentées : Santé, Défense, Vitesse, Chances de critique. */
  stats: string[];
  /** Coût en points de Lumina. */
  lumina: number | null;
}

export const NEVRONS = nevrons as Nevron[];
export const PICTOS = pictos as Picto[];
