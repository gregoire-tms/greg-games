/**
 * Corrections à la main des données importées du Clash Royale Wiki
 * (cards.json, généré par `npm run wiki:clash-royale`).
 *
 * Clé : l'`id` de la carte (stable, ne jamais le changer).
 */

/** Ce que la carte attaque. « none » : sorts sans dégâts, bâtiments qui n'attaquent pas. */
export type Target = "ground" | "air-ground" | "buildings" | "none";

export interface CardOverride {
  /** Nom affiché (sinon : nom français officiel connu, sinon nom anglais). */
  name?: string;
  /** Autres noms acceptés dans la recherche (surnoms, traductions probables). */
  aliases?: readonly string[];
  cost?: number;
  target?: Target;
  arena?: number;
  year?: number;
  exclude?: boolean;
}

export const OVERRIDES: Record<string, CardOverride> = {
  // Coût variable (celui de la carte copiée + 1) : impossible à comparer.
  mirror: { exclude: true },

  // Plusieurs unités ou un sort qui fait apparaître des troupes : la page ne dit pas ce qu'elles ciblent.
  "goblin-gang": { target: "air-ground" }, // les gobelins à lances touchent les unités aériennes
  "minion-horde": { target: "air-ground" },
  "skeleton-army": { target: "ground" },
  "goblin-barrel": { target: "ground" },
  graveyard: { target: "ground" },

  // Cartes sorties après la dernière traduction connue : nom anglais affiché, traduction probable
  // acceptée dans la recherche (à remplacer par le nom officiel si un ami le connaît).
  "barbarian-king": { aliases: ["Roi barbare"] },
  "goblin-curse": { aliases: ["Malédiction gobeline"] },
  "goblin-demolisher": { aliases: ["Démolisseur gobelin"] },
  "goblin-machine": { aliases: ["Machine gobeline"] },
  "little-prince": { aliases: ["Petit prince"] },
  "minion-giant": { aliases: ["Gargouille géante"] },
  "rune-giant": { aliases: ["Géant runique"] },
  "spirit-empress": { aliases: ["Impératrice des esprits"] },
  "suspicious-bush": { aliases: ["Buisson suspect"] },
  vines: { aliases: ["Lianes"] },
  void: { aliases: ["Néant"] },
};
