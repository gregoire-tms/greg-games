import type { CitationConfig } from "@/modes/citation/types";
import type { AttributeValue } from "@/modes/classic/types";
import citations from "./citations.json";
import { hollowKnightClassic } from "./classique";

/*
 * Mode Citation — Hollow Knight & Silksong.
 *
 * Mêmes personnages (noms, alias, mode hardcore) que le mode Classique. Les
 * répliques viennent du wiki français (`npm run citations:hollow-knight`,
 * citations.json ne se modifie pas à la main).
 */

/** Répliques à écarter (mauvais personnage, trop vague, spoiler…) : un morceau du texte suffit. */
const EXCLUDED: Record<string, readonly string[]> = {};

const quotes = citations as Record<string, string[]>;
const text = (v: AttributeValue) => (Array.isArray(v) ? v.join(", ") : String(v));

export const hollowKnightCitation: CitationConfig = {
  entityLabel: "personnage",
  entities: hollowKnightClassic.entities.flatMap(({ attrs, ...entity }) => {
    const excluded = EXCLUDED[entity.id] ?? [];
    const list = (quotes[entity.id] ?? []).filter((q) => !excluded.some((x) => q.includes(x)));
    if (list.length === 0) return [];
    return [
      {
        ...entity,
        quotes: list,
        hints: [
          { label: "Jeu", value: text(attrs.jeux) },
          { label: "Zones", value: text(attrs.zones) },
        ],
      },
    ];
  }),
};
