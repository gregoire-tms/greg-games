/**
 * Mode « Zoom » : on devine une entité d'après un gros plan pixelisé sur une
 * partie de son image, qui dézoome et se dépixelise à chaque essai raté. Une
 * fois l'image entière visible, chaque essai raté débloque un indice.
 *
 * Le moteur est générique : un univers fournit une `ZoomConfig`.
 */
import type { GuessEntity } from "@/modes/shared/types";

export interface ZoomEntity extends GuessEntity {
  /** Image détourée (fond transparent). Son nom de fichier ne doit pas dévoiler la réponse. */
  picture: string;
  /** Où zoomer au début : 0-1 depuis le coin en haut à gauche de l'image. */
  focus: { x: number; y: number };
  /** Indices débloqués dans cet ordre (jeu, rôle, zone…). */
  hints?: readonly { label: string; value: string }[];
}

export interface ZoomConfig {
  /** Ce qu'on devine, au singulier : « personnage », « carte »… */
  entityLabel: string;
  /** Pour accorder les phrases : « une carte », « la carte du jour ». */
  entityFeminine?: boolean;
  entities: readonly ZoomEntity[];
}
