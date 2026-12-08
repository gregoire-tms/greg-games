/**
 * Mode « Citation » : qui a dit ça ? On devine un personnage d'après une de ses
 * répliques ; chaque série d'essais ratés en dévoile une autre, puis des indices.
 *
 * Le moteur est générique : un univers fournit une `CitationConfig`. Il sert
 * aussi au mode Description (deviner d'après la description dans le jeu).
 */
import type { GuessEntity } from "@/modes/shared/types";

export interface CitationEntity extends GuessEntity {
  /** Ses répliques, sans son nom (ça donnerait la réponse). */
  quotes: readonly string[];
  /** Indices débloqués dans cet ordre une fois les répliques épuisées (jeu, zone…). */
  hints?: readonly { label: string; value: string }[];
}

export interface CitationConfig {
  /** Ce qu'on devine, au singulier : « personnage »… */
  entityLabel: string;
  /** Pour accorder les phrases : « une carte », « la carte du jour ». */
  entityFeminine?: boolean;
  /** Le nom des textes, pour « Une autre réplique dans 2 essais » (par défaut « réplique »). */
  quoteLabel?: string;
  entities: readonly CitationEntity[];
}
