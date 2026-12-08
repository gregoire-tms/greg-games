import type { ClassicConfig, Entity } from "@/modes/classic/types";
import { NEVRONS, type Element, type Nevron } from "./data";
import { OVERRIDES } from "./overrides";

/*
 * Mode Classique — Clair Obscur : Expedition 33 (Nevrons et boss).
 *
 * Les données viennent du Clair Obscur Wiki anglais et du wiki français pour
 * les noms de zones (npm run wiki:clair-obscur → nevrons.json), corrigées à la
 * main dans overrides.ts. Les variantes chromatiques (boss optionnels qui
 * reprennent un Nevron de base) ne sont qu'en mode hardcore.
 */

/** Toutes les infos d'un Nevron, corrections comprises. */
export interface Resolved {
  nevron: Nevron;
  name: string;
  aliases: string[];
  type: Nevron["type"];
  weaknesses: readonly Element[];
  resistances: readonly Element[];
  zones: readonly string[];
  chromatic: boolean;
}

/** « Chromatic Lancelier » → « Lancelier chromatique », comme dans la version française. */
function frenchName(name: string): string {
  const chromatic = /^Chromatic (.+)$/.exec(name);
  return chromatic ? `${chromatic[1]} chromatique` : name;
}

function resolve(n: Nevron): Resolved | null {
  const o = OVERRIDES[n.id] ?? {};
  if (o.exclude) return null;
  const name = o.name ?? frenchName(n.name);
  return {
    nevron: n,
    name,
    aliases: [...new Set([n.name, n.wiki, ...(o.aliases ?? [])])].filter((a) => a && a !== name),
    type: o.type ?? n.type,
    weaknesses: o.weaknesses ?? n.weaknesses,
    resistances: o.resistances ?? n.resistances,
    zones: o.zones ?? n.zones,
    chromatic: /^Chromatic /.test(n.name),
  };
}

/** Seuls ceux dont on sait où on les combat. */
export const RESOLVED: readonly Resolved[] = NEVRONS.flatMap((n) => resolve(n) ?? []).filter((r) => r.zones.length > 0);

const entities: Entity[] = RESOLVED.map((r) => ({
  id: r.nevron.id,
  name: r.name,
  aliases: r.aliases,
  hardcoreOnly: r.chromatic || undefined,
  attrs: {
    type: r.type,
    faiblesses: r.weaknesses.length > 0 ? r.weaknesses : ["Aucune"],
    resistances: r.resistances.length > 0 ? r.resistances : ["Aucune"],
    zones: r.zones,
  },
}));

export const clairObscurClassic: ClassicConfig = {
  entityLabel: "Nevron",
  attributes: [
    { key: "type", label: "Type", type: "exact", help: "Nevron ordinaire, boss de l'histoire ou boss optionnel." },
    { key: "faiblesses", label: "Faiblesses", type: "multi", help: "les éléments qui lui font plus de dégâts. Orange : au moins un en commun." },
    { key: "resistances", label: "Résistances", type: "multi", help: "les éléments auxquels il résiste, qu'il annule ou qu'il absorbe." },
    { key: "zones", label: "Zones", type: "multi", help: "où on l'affronte (noms de la version française)." },
  ],
  entities,
};
