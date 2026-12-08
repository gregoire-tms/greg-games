import type { ClassicConfig, Entity } from "@/modes/classic/types";
import { CHARACTERS, type Character } from "./characters";
import { OVERRIDES } from "./overrides";

/*
 * Mode Classique — Marvel Cinematic Universe.
 *
 * Les données viennent du Wiki Univers Cinématographique Marvel (npm run
 * wiki:mcu → characters.json), corrigées à la main dans overrides.ts. Les
 * personnages vus dans au moins KNOWN films sont en mode normal ; les autres
 * (un seul film), en mode hardcore.
 */

const KNOWN = 2;

/** Toutes les infos d'un personnage, corrections comprises. */
export interface Resolved {
  character: Character;
  name: string;
  aliases: string[];
  gender: "Masculin" | "Féminin";
  species: string;
  groups: readonly string[];
  dead: boolean;
  actor: string | null;
  known: boolean;
}

function resolve(c: Character): Resolved | null {
  const o = OVERRIDES[c.id] ?? {};
  if (o.exclude) return null;
  const gender = o.gender ?? c.gender;
  if (!gender) throw new Error(`MCU : genre inconnu pour « ${c.id} » (à corriger dans overrides.ts)`);
  const name = o.name ?? c.name;
  return {
    character: c,
    name,
    aliases: [...new Set([c.name, ...c.aliases, ...(o.aliases ?? [])])].filter((a) => a && a !== name),
    gender,
    species: o.species ?? c.species ?? "Inconnue",
    groups: o.groups ?? c.groups,
    dead: o.dead ?? c.dead,
    actor: o.actor !== undefined ? o.actor : c.actor,
    known: o.known ?? c.films.length >= KNOWN,
  };
}

export const RESOLVED: readonly Resolved[] = CHARACTERS.flatMap((c) => resolve(c) ?? []);

const entities: Entity[] = RESOLVED.map((r) => ({
  id: r.character.id,
  name: r.name,
  aliases: r.aliases,
  hardcoreOnly: !r.known || undefined,
  attrs: {
    genre: r.gender,
    espece: r.species,
    groupes: r.groups.length > 0 ? r.groups : ["Aucun"],
    etat: r.dead ? "Mort" : "Vivant",
    apparition: r.character.firstYear,
    films: r.character.films.length,
  },
}));

export const mcuClassic: ClassicConfig = {
  entityLabel: "personnage",
  attributes: [
    { key: "genre", label: "Genre", type: "exact" },
    { key: "espece", label: "Espèce", type: "exact", help: "humain, Asgardien, Kree… « Extraterrestre » regroupe les espèces rares ; « Divinité », les dieux et entités cosmiques." },
    {
      key: "groupes",
      label: "Groupes",
      type: "multi",
      help: "Avengers, S.H.I.E.L.D., HYDRA, Gardiens de la galaxie… même quittés depuis. Orange : au moins un en commun.",
    },
    { key: "etat", label: "État", type: "exact", help: "vivant ou mort dans la dernière œuvre où il apparaît (même s'il a été mort un temps)." },
    { key: "apparition", label: "1er film", type: "number", help: "l'année de sortie du premier film du MCU où il apparaît." },
    { key: "films", label: "Films", type: "number", help: "le nombre de films du MCU où il apparaît vraiment (pas les simples mentions)." },
  ],
  entities,
};
