import raw from "./characters.json";

/** Un personnage tel que l'écrit `npm run wiki:game-of-thrones` (voir scripts/game-of-thrones.ts). */
export interface Character {
  id: string;
  /** Titre de la page sur le wiki. */
  wiki: string;
  name: string;
  /** Nom complet, surnoms, nom anglais : acceptés dans la recherche. */
  aliases: string[];
  gender: "Masculin" | "Féminin" | null;
  /** Maisons et groupes auxquels il a prêté allégeance (Maison Stark, Garde de Nuit…), même autrefois. */
  allegiances: string[];
  /** Région d'origine : Nord, Conflans, Essos… (null si on ne sait pas). */
  region: string | null;
  religion: string | null;
  /** Mort à la fin de la série. */
  dead: boolean;
  /** Saisons où il apparaît. */
  seasons: number[];
  /** Nombre d'épisodes où il apparaît. */
  episodes: number;
  /** Interprète dans la série (le premier cité). */
  actor: string | null;
  /** La citation en tête de sa page, s'il la prononce lui-même (mode Citation). */
  quote: string | null;
  /** Les premières phrases de sa page sur le wiki (mode Description), noms non masqués. */
  lead: string[];
}

export const CHARACTERS = raw as Character[];
