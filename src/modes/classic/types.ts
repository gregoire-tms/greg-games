/**
 * Mode « Classique » : le joueur propose un nom, et chaque attribut de sa
 * proposition est comparé à celui de la réponse (vert / orange / rouge + flèches).
 *
 * Le moteur est générique : un univers n'a qu'à fournir une `ClassicConfig`
 * (la liste des attributs + la liste des entités).
 */

/**
 * - `exact`   : une seule valeur texte, juste ou fausse.
 * - `multi`   : plusieurs valeurs (ex. zones). Orange si au moins une en commun.
 * - `ordinal` : une valeur dans une liste ordonnée (`order`), avec flèche ↑/↓.
 * - `number`  : un nombre (ex. coût en élixir, année), avec flèche ↑/↓.
 */
export type AttributeType = "exact" | "multi" | "ordinal" | "number";

export interface AttributeDef {
  key: string;
  label: string;
  type: AttributeType;
  /** Obligatoire pour `ordinal` : les valeurs possibles, de la plus petite à la plus grande. */
  order?: readonly string[];
  /** Suffixe affiché après un nombre (ex. « élixir »). */
  unit?: string;
}

export type AttributeValue = string | number | readonly string[];

export interface Entity {
  /** Identifiant stable (ne jamais le changer : il sert au défi du jour et aux sauvegardes). */
  id: string;
  name: string;
  /** Autres noms acceptés dans la recherche (nom FR/EN, surnom…). */
  aliases?: readonly string[];
  attrs: Record<string, AttributeValue>;
  /** Image optionnelle, chemin depuis /public (ex. "/universes/hollow-knight/hornet.webp"). */
  image?: string;
  /** Personnage obscur, générique ou anonyme : n'apparaît qu'en mode hardcore. */
  hardcoreOnly?: boolean;
}

export interface ClassicConfig {
  /** Ce qu'on devine, au singulier : « personnage », « carte »… */
  entityLabel: string;
  attributes: readonly AttributeDef[];
  entities: readonly Entity[];
}

export type Verdict = "correct" | "partial" | "wrong";
export type Direction = "up" | "down" | null;

export interface CellResult {
  key: string;
  verdict: Verdict;
  /** « up » = la réponse est plus haute / plus tardive que la proposition. */
  direction: Direction;
  display: string;
  /** Les valeurs de la proposition, une par ligne à l'affichage. */
  values: readonly string[];
}
