/**
 * Corrections à la main des données importées du Wiki Game of Thrones
 * (characters.json, généré par `npm run wiki:game-of-thrones`).
 *
 * Clé : l'`id` du personnage (stable, ne jamais le changer).
 */

export interface CharacterOverride {
  /** Nom affiché (sinon : le titre de la page du wiki). */
  name?: string;
  /** Autres noms acceptés dans la recherche. */
  aliases?: readonly string[];
  gender?: "Masculin" | "Féminin";
  allegiances?: readonly string[];
  region?: string;
  religion?: string;
  dead?: boolean;
  actor?: string | null;
  /** Force le personnage en mode normal (sinon : selon son nombre d'épisodes). */
  known?: boolean;
  exclude?: boolean;
}

export const OVERRIDES: Record<string, CharacterOverride> = {
  // Peu d'épisodes, mais inoubliables : en mode normal.
  "robert-baratheon": { known: true },
  "viserys-targaryen": { known: true },
  "oberyn-martell": { known: true },
  "walder-frey": { known: true },
  "lysa-arryn": { known: true },
  "mance-rayder": { known: true },
  "syrio-forel": { known: true },
  craster: { known: true },
  "wun-weg-wun-dar-wun": { known: true },
  "lyanna-stark": { known: true },
  "randyll-tarly": { known: true },

  // Le fils de Vère, à ne pas confondre avec Samwell Tarly.
  sam: { name: "Petit Sam" },
};
