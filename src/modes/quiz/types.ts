/**
 * Mode « Quiz » : une série de questions à choix multiples (10 par jour).
 *
 * Le moteur est générique : un univers fournit une `QuizConfig`, souvent
 * générée à partir de ses autres données (personnages, répliques…).
 */

export interface QuizQuestion {
  /**
   * Stable : sert au défi du jour et aux sauvegardes. De la forme « type:sujet »
   * (« cout:knight ») : une partie mélange les types de questions.
   */
  id: string;
  prompt: string;
  /** Une réplique affichée en grand. */
  quote?: string;
  /** Une image (personnage détouré…). Son nom de fichier ne doit pas dévoiler la réponse. */
  image?: string;
  answer: string;
  /** Les mauvaises réponses proposées (3 en général). */
  wrong: readonly string[];
  /** Affiché une fois la réponse donnée. */
  explanation?: string;
}

export interface QuizConfig {
  questions: readonly QuizQuestion[];
}
