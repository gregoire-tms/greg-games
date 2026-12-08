import type { ClassicConfig, Entity } from "@/modes/classic/types";
import { CHARACTERS, type Character } from "./characters";
import { OVERRIDES } from "./overrides";

/*
 * Mode Classique — Game of Thrones (la série).
 *
 * Les données viennent du Wiki Game of Thrones (npm run wiki:game-of-thrones →
 * characters.json), corrigées à la main dans overrides.ts. Les personnages vus
 * dans au moins KNOWN épisodes sont en mode normal ; ceux d'au moins 2
 * épisodes, en mode hardcore.
 */

const KNOWN = 8;
const MIN_EPISODES = 2;

/** Toutes les infos d'un personnage, corrections comprises. */
export interface Resolved {
  character: Character;
  name: string;
  aliases: string[];
  gender: "Masculin" | "Féminin";
  allegiances: readonly string[];
  region: string;
  religion: string;
  dead: boolean;
  actor: string | null;
  known: boolean;
}

function resolve(c: Character): Resolved | null {
  const o = OVERRIDES[c.id] ?? {};
  if (o.exclude || c.episodes < MIN_EPISODES) return null;
  const gender = o.gender ?? c.gender;
  if (!gender) throw new Error(`Game of Thrones : genre inconnu pour « ${c.id} » (à corriger dans overrides.ts)`);
  const name = o.name ?? c.name;
  return {
    character: c,
    name,
    aliases: [...new Set([c.name, ...c.aliases, ...(o.aliases ?? [])])].filter((a) => a && a !== name),
    gender,
    allegiances: o.allegiances ?? c.allegiances,
    region: o.region ?? c.region ?? "Inconnue",
    religion: o.religion ?? c.religion ?? "Inconnue",
    dead: o.dead ?? c.dead,
    actor: o.actor !== undefined ? o.actor : c.actor,
    known: o.known ?? c.episodes >= KNOWN,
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
    allegeance: r.allegiances.length > 0 ? r.allegiances : ["Aucune"],
    region: r.region,
    etat: r.dead ? "Mort" : "Vivant",
    saison: Math.min(...r.character.seasons),
    episodes: r.character.episodes,
  },
}));

export const gameOfThronesClassic: ClassicConfig = {
  entityLabel: "personnage",
  attributes: [
    { key: "genre", label: "Genre", type: "exact" },
    {
      key: "allegeance",
      label: "Allégeance",
      type: "multi",
      help: "ses maisons (Stark, Lannister…) et ses groupes (Garde de Nuit, Garde Royale…), même passés. Orange : au moins un en commun.",
    },
    { key: "region", label: "Région", type: "exact", help: "sa région d'origine. Les villes et peuples de l'autre continent sont regroupés sous « Essos »." },
    { key: "etat", label: "État", type: "exact", help: "vivant ou mort à la fin de la série." },
    { key: "saison", label: "1re saison", type: "number", help: "la saison de sa première apparition." },
    { key: "episodes", label: "Épisodes", type: "number", help: "le nombre d'épisodes où il apparaît." },
  ],
  entities,
};
