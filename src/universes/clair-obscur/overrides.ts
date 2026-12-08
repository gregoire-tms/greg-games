import type { Element, Nevron } from "./data";

/**
 * Corrections à la main des Nevrons et boss importés du wiki anglais
 * (nevrons.json, généré par `npm run wiki:clair-obscur`).
 *
 * Clé : l'`id` (stable, ne jamais le changer). Les noms anglais restent
 * acceptés dans la recherche.
 */
export interface NevronOverride {
  /** Nom dans la version française du jeu. */
  name?: string;
  aliases?: readonly string[];
  type?: Nevron["type"];
  weaknesses?: readonly Element[];
  resistances?: readonly Element[];
  zones?: readonly string[];
  exclude?: boolean;
}

export const OVERRIDES: Record<string, NevronOverride> = {
  "the-paintress": { name: "La Peintresse" },
};
