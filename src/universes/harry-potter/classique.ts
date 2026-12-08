import type { ClassicConfig, Entity } from "@/modes/classic/types";
import { CHARACTERS, type Character, type House } from "./characters";
import { OVERRIDES, SPECIES, STATUSES, type Species, type Status } from "./overrides";

/*
 * Mode Classique — Harry Potter.
 *
 * Les données viennent du Wiki Harry Potter (npm run wiki:harry-potter →
 * characters.json), corrigées à la main dans overrides.ts.
 */

export const BOOKS = [
  "à l'école des sorciers",
  "la Chambre des secrets",
  "le Prisonnier d'Azkaban",
  "la Coupe de feu",
  "l'Ordre du phénix",
  "le Prince de sang-mêlé",
  "les Reliques de la Mort",
] as const;

export const TOMES = BOOKS.map((_, i) => `Tome ${i + 1}`);

/** Toutes les infos d'un personnage, corrections comprises. */
export interface Resolved {
  character: Character;
  name: string;
  aliases: string[];
  gender: "Masculin" | "Féminin";
  species: Species;
  status: Status;
  house: House | "Inconnue" | "Aucune";
  groups: readonly string[];
  firstBook: number;
  dead: boolean;
  actor: string | null;
  patronus: string | null;
  minor: boolean;
}

function resolve(c: Character): Resolved | null {
  const o = OVERRIDES[c.id] ?? {};
  if (o.exclude) return null;
  const gender = o.gender ?? c.gender;
  const species = o.species ?? ((SPECIES as readonly string[]).find((s) => s === c.species) as Species | undefined);
  const firstBook = o.firstBook ?? c.firstBook;
  if (!gender || !species || !firstBook) {
    throw new Error(`Harry Potter : données incomplètes pour « ${c.id} » (à corriger dans overrides.ts)`);
  }
  const knownStatus = (STATUSES as readonly string[]).find((s) => s === c.status) as Status | undefined;
  const human = species === "Humain" || species === "Demi-géant" || species === "Fantôme";
  const status = o.status ?? (human ? (knownStatus ?? "Inconnu") : "Non humain");
  // Sans maison connue : les Moldus, Cracmols et créatures ne sont pas allés à Poudlard ; un sorcier, si (sauf correction).
  const wizard = human && status !== "Moldu" && status !== "Cracmol";
  const house = o.house ?? c.house ?? (wizard ? "Inconnue" : "Aucune");
  const name = o.name ?? c.name;
  return {
    character: c,
    name,
    aliases: [...new Set([c.name, ...c.aliases, ...(o.aliases ?? [])])].filter((a) => a && a !== name),
    gender,
    species,
    status,
    house,
    groups: o.groups ?? c.groups,
    firstBook,
    dead: o.dead ?? c.death !== null,
    actor: o.actor !== undefined ? o.actor : c.actor,
    patronus: o.patronus !== undefined ? o.patronus : c.patronus,
    minor: o.minor ?? c.minor,
  };
}

export const RESOLVED: readonly Resolved[] = CHARACTERS.flatMap((c) => resolve(c) ?? []);

const entities: Entity[] = RESOLVED.map((r) => ({
  id: r.character.id,
  name: r.name,
  aliases: r.aliases,
  hardcoreOnly: r.minor || undefined,
  attrs: {
    genre: r.gender,
    espece: r.species,
    sang: r.status,
    maison: r.house,
    groupes: r.groups.length > 0 ? r.groups : ["Aucun"],
    apparition: TOMES[r.firstBook - 1],
    etat: r.dead ? "Mort" : "Vivant",
  },
}));

export const harryPotterClassic: ClassicConfig = {
  entityLabel: "personnage",
  attributes: [
    { key: "genre", label: "Genre", type: "exact" },
    { key: "espece", label: "Espèce", type: "exact", help: "humain, elfe de maison, fantôme, centaure… « Créature » : les animaux (Hedwige, Buck, Aragog…)." },
    {
      key: "sang",
      label: "Sang",
      type: "exact",
      help: "le statut du sang : Sang-Pur, Sang-Mêlé, Né-Moldu, Moldu ou Cracmol. « Non humain » pour les elfes, créatures…",
    },
    {
      key: "maison",
      label: "Maison",
      type: "exact",
      help: "sa maison à Poudlard. « Inconnue » : allé à Poudlard, mais les livres ne disent pas dans quelle maison. « Aucune » : pas élève à Poudlard.",
    },
    {
      key: "groupes",
      label: "Groupes",
      type: "multi",
      help: "Ordre du Phénix, Armée de Dumbledore, Mangemorts, ministère de la Magie, personnel de Poudlard (même un temps). Orange : au moins un en commun.",
    },
    {
      key: "apparition",
      label: "Apparition",
      type: "ordinal",
      order: TOMES,
      help: `le tome où il apparaît (ou est cité) pour la première fois : ${BOOKS.map((b, i) => `${i + 1}. ${b}`).join(", ")}.`,
    },
    { key: "etat", label: "État", type: "exact", help: "vivant ou mort à la fin du tome 7 (avant l'épilogue)." },
  ],
  entities,
};
