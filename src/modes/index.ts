export type ModeId = "classique" | "zoom" | "citation" | "description" | "carte" | "quiz";

export interface ModeInfo {
  id: ModeId;
  name: string;
  description: string;
}

/** Tous les modes de jeu, dans l'ordre d'affichage. */
export const MODES: readonly ModeInfo[] = [
  { id: "classique", name: "Classique", description: "Devine avec des indices sur chaque caractéristique." },
  { id: "zoom", name: "Zoom", description: "Un gros plan pixelisé qui dézoome à chaque essai." },
  { id: "citation", name: "Citation", description: "Qui a dit ça ?" },
  { id: "description", name: "Description", description: "Devine d'après sa description dans le jeu." },
  { id: "carte", name: "Carte", description: "Une capture d'écran : trouve l'endroit sur la carte." },
  { id: "quiz", name: "Quiz", description: "Des questions pour les vrais connaisseurs." },
];

export function getMode(id: string): ModeInfo | undefined {
  return MODES.find((m) => m.id === id);
}
