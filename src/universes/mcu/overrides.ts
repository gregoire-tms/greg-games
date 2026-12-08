/**
 * Corrections à la main des données importées du Wiki Univers Cinématographique
 * Marvel (characters.json, généré par `npm run wiki:mcu`).
 *
 * Clé : l'`id` du personnage (stable, ne jamais le changer).
 */

export interface CharacterOverride {
  /** Nom affiché (sinon : le titre de la page du wiki). */
  name?: string;
  /** Autres noms acceptés dans la recherche. */
  aliases?: readonly string[];
  gender?: "Masculin" | "Féminin";
  species?: string;
  groups?: readonly string[];
  dead?: boolean;
  actor?: string | null;
  /** Force le personnage en mode normal (sinon : selon son nombre de films). */
  known?: boolean;
  exclude?: boolean;
}

const known = { known: true } as const;
const alien = { species: "Extraterrestre" } as const;

export const OVERRIDES: Record<string, CharacterOverride> = {
  // Un seul film, mais impossible à oublier : en mode normal.
  ultron: known,
  "hela-odinsdottir": known,
  ego: known,
  "xu-shang-chi": { ...known, name: "Shang-Chi" },
  "xu-wenwu": { ...known, name: "Wenwu" },
  "wade-wilson": known,
  "james-howlett": { ...known, name: "Logan" },
  "quentin-beck": known,
  "adrian-toomes": known,
  "en-dwi-gast": known,
  "kamala-khan": known,
  "karl-mordo": known,
  "yon-rogg": known,
  "kate-bishop": known,
  dormammu: known,
  "helmut-zemo": known,
  ikaris: known,
  sersi: known,

  // Espèce jamais nommée dans les films.
  autre: alien,
  "corvus-glaive": alien,
  "cull-obsidian": alien,
  drax: alien,
  "ebony-maw": alien,
  "proxima-midnight": alien,
  "stakar-ogord": alien,
  "taneleer-tivan": alien,

  // Genre et espèce absents du wiki.
  venom: { gender: "Masculin", species: "Extraterrestre" },
  // Un monstre plus qu'un personnage.
  gargantos: { exclude: true },

  // Doublon de la page de Peter Parker (le Spider-Man des films Marvel Studios).
  "peter-parker-spider-man-original": { exclude: true },
};
