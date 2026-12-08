/**
 * Corrections à la main des données importées du Wiki Harry Potter
 * (characters.json, généré par `npm run wiki:harry-potter`).
 *
 * Clé : l'`id` du personnage (stable, ne jamais le changer).
 */
import type { House } from "./characters";

export const SPECIES = [
  "Humain",
  "Demi-géant",
  "Géant",
  "Elfe de maison",
  "Gobelin",
  "Centaure",
  "Fantôme",
  "Esprit frappeur",
  "Créature",
] as const;
export type Species = (typeof SPECIES)[number];

/** « Non humain » : elfes, gobelins, créatures… */
export const STATUSES = ["Sang-Pur", "Sang-Mêlé", "Né-Moldu", "Moldu", "Cracmol", "Inconnu", "Non humain"] as const;
export type Status = (typeof STATUSES)[number];

export const GROUPS = ["Ordre du Phénix", "Armée de Dumbledore", "Mangemorts", "Ministère de la Magie", "Personnel de Poudlard"] as const;
export type Group = (typeof GROUPS)[number];

export interface CharacterOverride {
  /** Nom affiché (sinon : le titre de la page du wiki). */
  name?: string;
  /** Autres noms acceptés dans la recherche. */
  aliases?: readonly string[];
  gender?: "Masculin" | "Féminin";
  species?: Species;
  status?: Status;
  /** « Inconnue » : est allé à Poudlard, maison jamais dite. « Aucune » : pas allé à Poudlard. */
  house?: House | "Inconnue" | "Aucune";
  groups?: readonly Group[];
  firstBook?: number;
  /** Mort avant la fin du tome 7. */
  dead?: boolean;
  actor?: string | null;
  patronus?: string | null;
  /** Seulement en mode hardcore. */
  minor?: boolean;
  exclude?: boolean;
}

export const OVERRIDES: Record<string, CharacterOverride> = {
  // Le nom que tout le monde connaît.
  "tom-jedusor": { name: "Voldemort", aliases: ["Tom Jedusor", "Lord Voldemort", "Vous-Savez-Qui"] },
  "barty-croupton-jr": { aliases: ["Barty Croupton Junior", "Croupton Jr"] },
  "barty-croupton-sr": { aliases: ["Barty Croupton Senior", "Croupton Sr"] },

  // Pas élèves à Poudlard : autres écoles, ou pas d'école du tout.
  "fleur-delacour": { house: "Aucune" },
  "gabrielle-delacour": { house: "Aucune" },
  "viktor-krum": { house: "Aucune" },
  "igor-karkaroff": { house: "Aucune" },
  "gellert-grindelwald": { house: "Aucune" },

  // Espèce : le champ « sang » du wiki ne le dit pas (ou mal).
  "rubeus-hagrid": { species: "Demi-géant" },
  "olympe-maxime": { species: "Demi-géant", house: "Aucune" },
  "filius-flitwick": { species: "Humain" }, // un ancêtre gobelin, mais sorcier
  "angelina-johnson": { species: "Humain" },
  "mimi-geignarde": { species: "Fantôme" },
  "dame-grise": { species: "Fantôme" },
  "moine-gras": { species: "Fantôme" },
  peeves: { gender: "Masculin", actor: null }, // ses scènes ont été coupées des films
  pattenrond: { gender: "Masculin" },
  touffu: { gender: "Masculin" },
  "grosse-dame": { exclude: true }, // un tableau

  // Familles de Sang-Pur (les « vingt-huit sacrés »).
  "amycus-carrow": { status: "Sang-Pur" },
  "alecto-carrow": { status: "Sang-Pur" },
  "walden-macnair": { status: "Sang-Pur" },

  // Morte bien après la saga (2020, selon le wiki).
  "petunia-dursley": { dead: false },

  // Interprète d'un jeu vidéo, pas des films.
  "cuthbert-binns": { actor: null },
};
