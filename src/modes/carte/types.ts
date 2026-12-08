/**
 * Mode « Carte » : une capture d'écran du jeu, il faut retrouver l'endroit sur
 * la carte (à la GeoGuessr). Plusieurs lieux par partie, des points selon la
 * distance.
 *
 * Le moteur est générique : un univers fournit une `CarteConfig`.
 */

export interface CartePlace {
  /** Stable : sert au défi du jour et aux sauvegardes. */
  id: string;
  /** Capture d'écran. Son nom de fichier ne doit pas dévoiler la réponse. */
  picture: string;
  /** Position sur la carte, en pixels de l'image de la carte. */
  x: number;
  y: number;
  /** D'où vient la capture (affiché une fois la réponse donnée). */
  credit?: { label: string; url: string };
}

export interface CarteConfig {
  /** Nom de la carte : « Hallownest »… */
  name: string;
  map: { src: string; width: number; height: number };
  places: readonly CartePlace[];
}
