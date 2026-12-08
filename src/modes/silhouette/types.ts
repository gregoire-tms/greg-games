/**
 * Mode « Silhouette » : on devine une entité d'après sa silhouette, pixelisée
 * au début et de plus en plus nette à chaque essai raté. Une fois nette,
 * chaque nouvel essai raté débloque un indice.
 *
 * Le moteur est générique : un univers fournit une `SilhouetteConfig`.
 */
import type { GuessEntity } from "@/modes/shared/types";

export interface SilhouetteEntity extends GuessEntity {
  /** Silhouette noire sur fond transparent. Son nom de fichier ne doit pas dévoiler la réponse. */
  silhouette: string;
  /** La même image en couleurs, montrée en fin de partie. */
  full: string;
  /** Indices débloqués dans cet ordre (jeu, rôle, zone…). */
  hints?: readonly { label: string; value: string }[];
}

export interface SilhouetteConfig {
  /** Ce qu'on devine, au singulier : « personnage », « carte »… */
  entityLabel: string;
  entities: readonly SilhouetteEntity[];
}
