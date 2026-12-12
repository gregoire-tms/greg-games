/**
 * Mode « Carte » : une capture d'écran du jeu, il faut retrouver l'endroit sur
 * la carte (à la GeoGuessr). Plusieurs lieux par partie, des points selon la
 * distance, un temps limité par lieu.
 *
 * Le moteur est générique : un univers fournit une `CarteConfig`, avec une ou
 * plusieurs cartes. S'il y en a plusieurs, on choisit la sienne ou on les
 * mélange (il faut alors aussi trouver la bonne carte).
 */

export interface CartePlace {
  /** Stable : sert au défi du jour et aux sauvegardes. Unique parmi toutes les cartes de l'univers. */
  id: string;
  /** Capture d'écran. Son nom de fichier ne doit pas dévoiler la réponse. */
  picture: string;
  /** Position sur la carte, en pixels de l'image de la carte. */
  x: number;
  y: number;
  /** D'où vient la capture (affiché une fois la réponse donnée). */
  credit?: { label: string; url: string };
}

export interface CarteMap {
  /** Stable : sert au défi du jour et aux sauvegardes. */
  id: string;
  /** Nom du lieu représenté : « Hallownest »… */
  name: string;
  /** Nom du bouton qui choisit cette carte : « Hollow Knight »… */
  label: string;
  src: string;
  width: number;
  height: number;
  places: readonly CartePlace[];
}

export interface CarteConfig {
  maps: readonly CarteMap[];
}
