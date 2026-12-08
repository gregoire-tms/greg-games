import raw from "./characters.json";

/** Un personnage tel que l'écrit `npm run wiki:mcu` (voir scripts/mcu.ts). */
export interface Character {
  id: string;
  /** Titre de la page sur le wiki. */
  wiki: string;
  name: string;
  /** Nom complet, noms de code, nom anglais : acceptés dans la recherche. */
  aliases: string[];
  gender: "Masculin" | "Féminin" | null;
  /** Humain, Asgardien, Kree… (null si on ne sait pas). */
  species: string | null;
  /** Avengers, S.H.I.E.L.D., HYDRA… (même autrefois). */
  groups: string[];
  dead: boolean;
  /** Films où il apparaît vraiment (pas les simples mentions ni les photos), dans l'ordre de sortie. */
  films: string[];
  /** Année de sortie de son premier film. */
  firstYear: number;
  /** Interprète (le premier cité). */
  actor: string | null;
  /** Les premières phrases de sa page sur le wiki (mode Description), noms non masqués. */
  lead: string[];
}

export const CHARACTERS = raw as Character[];
