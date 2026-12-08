import type { AttributeValue } from "@/modes/classic/types";
import { redact } from "@/modes/citation/redact";
import type { CitationConfig } from "@/modes/citation/types";
import { CARDS } from "./cards";
import { clashRoyaleClassic } from "./classique";

/*
 * Mode Description — Clash Royale.
 *
 * On devine la carte d'après sa description officielle dans le jeu (en
 * français, via RoyaleAPI), où les mots de son nom sont masqués : « Le […] de
 * […] est une majestueuse créature volante… ». Mêmes cartes, noms et alias
 * que le mode Classique ; les cartes sans description française n'y sont pas.
 */

const descriptions = new Map(CARDS.map((c) => [c.id, c.description]));
const text = (v: AttributeValue) => (Array.isArray(v) ? v.join(", ") : String(v));

export const clashRoyaleDescription: CitationConfig = {
  entityLabel: "carte",
  entityFeminine: true,
  quoteLabel: "description",
  entities: clashRoyaleClassic.entities.flatMap(({ attrs, ...entity }) => {
    const description = descriptions.get(entity.id);
    if (!description) return [];
    return [
      {
        ...entity,
        quotes: [redact(description, [entity.name, ...(entity.aliases ?? [])])],
        hints: [
          { label: "Type", value: text(attrs.type) },
          { label: "Rareté", value: text(attrs.rarete) },
          { label: "Élixir", value: text(attrs.elixir) },
        ],
      },
    ];
  }),
};
