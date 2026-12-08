import raw from "./characters.json";

export const HOUSES = ["Gryffondor", "Serpentard", "Serdaigle", "Poufsouffle"] as const;
export type House = (typeof HOUSES)[number];

/** Un personnage tel que l'écrit `npm run wiki:harry-potter` (voir scripts/harry-potter.ts). */
export interface Character {
  id: string;
  /** Titre de la page sur le wiki. */
  wiki: string;
  name: string;
  /** Nom complet, surnoms, nom anglais : acceptés dans la recherche. */
  aliases: string[];
  gender: "Masculin" | "Féminin" | null;
  /** Champ « sang » de l'infobox, en texte. */
  blood: string;
  /** Lu dans « sang » : Humain, Elfe de maison, Fantôme… (null si on ne sait pas). */
  species: string | null;
  /** Pour les humains : Sang-Pur, Sang-Mêlé, Né-Moldu, Moldu, Cracmol (null si on ne sait pas). */
  status: string | null;
  house: House | null;
  /** Ordre du Phénix, Mangemorts… */
  groups: string[];
  /** Tome de la première apparition (1 à 7), null si hors des sept livres. */
  firstBook: number | null;
  /** Date de mort (texte), null s'il est vivant. */
  death: string | null;
  /** Interprète dans les films. */
  actor: string | null;
  patronus: string | null;
  /** Parents, frères et sœurs, conjoint… : « père », « épouse »… → titre de la page. */
  family: { relation: string; name: string }[];
  /** Les premières phrases de sa page sur le wiki (mode Description), noms non masqués. */
  lead: string[];
  /** Personnage secondaire : seulement en mode hardcore. */
  minor: boolean;
}

export const CHARACTERS = raw as Character[];
