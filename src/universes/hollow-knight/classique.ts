import type { ClassicConfig, Entity } from "@/modes/classic/types";
import { OVERRIDES } from "./overrides";
import wiki from "./wiki.json";

/*
 * Mode Classique — Hollow Knight & Silksong.
 *
 * Les données viennent du Hollow Knight Wiki (npm run wiki:hollow-knight → wiki.json),
 * corrigées à la main dans overrides.ts. Noms affichés en français quand le
 * wiki français les donne, sinon en anglais ; les deux marchent dans la recherche.
 */

export const APPARITIONS = [
  "Jeu de base",
  "Hidden Dreams",
  "The Grimm Troupe",
  "Lifeblood",
  "Godmaster",
  "Silksong",
] as const;

const VARIOUS = "Various";

/** Nom anglais d'une zone → nom affiché (français si connu). */
const zoneLabels = new Map<string, string>([[VARIOUS, "Plusieurs zones"]]);
for (const entry of wiki) for (const z of entry.zones) zoneLabels.set(z.en, z.fr ?? z.en);
const zoneLabel = (en: string) => zoneLabels.get(en) ?? en;

const entities: Entity[] = wiki.flatMap((entry): Entity[] => {
  const o = OVERRIDES[entry.id] ?? {};
  if (o.exclude) return [];

  const name = o.name ?? entry.name.fr ?? entry.name.en;
  const aliases = [...new Set([entry.name.en, entry.name.fr, ...(o.aliases ?? [])])].filter(
    (a): a is string => Boolean(a) && a !== name,
  );
  const roles = [...new Set([...(o.roles ?? entry.roles), ...(o.addRoles ?? [])])];
  const zones = (o.zones ?? entry.zones.map((z) => z.en)).map(zoneLabel);

  return [
    {
      id: entry.id,
      name,
      aliases,
      image: entry.image ?? undefined,
      hardcoreOnly: o.hardcore ?? entry.hardcore !== null,
      attrs: {
        jeux: o.games ?? entry.games,
        roles,
        zones,
        genre: o.gender ?? entry.gender,
        apparition: o.apparition ?? entry.apparition,
      },
    },
  ];
});

export const hollowKnightClassic: ClassicConfig = {
  entityLabel: "personnage",
  attributes: [
    { key: "jeux", label: "Jeu", type: "multi", help: "Hollow Knight, Silksong, ou les deux." },
    { key: "roles", label: "Rôle", type: "multi", help: "boss, marchand, maître du clou… (orange : au moins un rôle en commun)." },
    { key: "zones", label: "Zones", type: "multi", help: "où on rencontre le personnage (orange : au moins une zone en commun)." },
    { key: "genre", label: "Genre", type: "exact" },
    {
      key: "apparition",
      label: "Apparition",
      type: "ordinal",
      order: APPARITIONS,
      help: "le jeu ou la mise à jour gratuite où le personnage est apparu, dans l'ordre de sortie (Hollow Knight, ses 4 extensions, puis Silksong).",
    },
  ],
  entities,
};
