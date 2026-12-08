import type { ClassicConfig, Entity } from "@/modes/classic/types";
import { CARDS } from "./cards";
import { OVERRIDES, type Target } from "./overrides";

/*
 * Mode Classique — Clash Royale.
 *
 * Les données viennent du Clash Royale Wiki (npm run wiki:clash-royale →
 * cards.json), corrigées à la main dans overrides.ts. Noms affichés en
 * français quand on connaît la traduction officielle, sinon en anglais ; les
 * deux marchent dans la recherche.
 */

export const RARITIES = ["Commune", "Rare", "Épique", "Légendaire", "Champion"] as const;
const RARITY: Record<string, (typeof RARITIES)[number]> = {
  Common: "Commune",
  Rare: "Rare",
  Epic: "Épique",
  Legendary: "Légendaire",
  Champion: "Champion",
};

const TYPE: Record<string, string> = { Troop: "Troupe", Spell: "Sort", Building: "Bâtiment" };

/** Ce que la carte attaque, en cases comparables : « Air, Sol » est en partie juste face à « Sol ». */
const TARGET: Record<Target, readonly string[]> = {
  ground: ["Sol"],
  "air-ground": ["Air", "Sol"],
  buildings: ["Bâtiments"],
  none: ["Aucune"],
};

const arenaLabel = (n: number) => (n === 0 ? "Camp d'entraînement" : `Arène ${n}`);
const lastArena = Math.max(...CARDS.map((c) => c.arena ?? 0));
export const ARENAS = Array.from({ length: lastArena + 1 }, (_, n) => arenaLabel(n));

const entities: Entity[] = CARDS.flatMap((card): Entity[] => {
  const o = OVERRIDES[card.id] ?? {};
  if (o.exclude) return [];
  const cost = o.cost ?? card.cost;
  const target = o.target ?? card.target;
  const arena = o.arena ?? card.arena;
  const year = o.year ?? card.year;
  if (cost === null || target === null || arena === null || year === null) {
    throw new Error(`Clash Royale : données incomplètes pour « ${card.id} » (à corriger dans overrides.ts)`);
  }

  const name = o.name ?? card.name.fr ?? card.name.en;
  const aliases = [...new Set([card.name.en, card.name.fr, ...(o.aliases ?? [])])].filter(
    (a): a is string => Boolean(a) && a !== name,
  );
  return [
    {
      id: card.id,
      name,
      aliases,
      image: card.image ?? undefined,
      attrs: {
        elixir: cost,
        rarete: RARITY[card.rarity],
        type: TYPE[card.type],
        cible: TARGET[target],
        arene: arenaLabel(arena),
        sortie: year,
      },
    },
  ];
});

export const clashRoyaleClassic: ClassicConfig = {
  entityLabel: "carte",
  entityFeminine: true,
  attributes: [
    { key: "elixir", label: "Élixir", type: "number" },
    { key: "rarete", label: "Rareté", type: "ordinal", order: RARITIES },
    { key: "type", label: "Type", type: "exact" },
    { key: "cible", label: "Cible", type: "multi" },
    { key: "arene", label: "Arène", type: "ordinal", order: ARENAS },
    { key: "sortie", label: "Sortie", type: "number" },
  ],
  entities,
};
