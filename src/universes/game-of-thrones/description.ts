import type { AttributeValue } from "@/modes/classic/types";
import { redact } from "@/modes/citation/redact";
import type { CitationConfig } from "@/modes/citation/types";
import { CHARACTERS } from "./characters";
import { gameOfThronesClassic } from "./classique";

/*
 * Mode Description — Game of Thrones.
 *
 * On devine le personnage d'après les premières phrases de sa page sur le Wiki
 * Game of Thrones, où les mots de son nom sont masqués. On commence par la
 * dernière phrase, souvent la moins évidente ; chaque série d'essais ratés en
 * dévoile une autre, jusqu'à la première, puis des indices.
 */

const byId = new Map(CHARACTERS.map((c) => [c.id, c]));
const text = (v: AttributeValue) => (Array.isArray(v) ? v.join(", ") : String(v));
/** Les noms propres à masquer (pas les surnoms faits de mots courants). */
const isProperName = (alias: string) => alias.split(/[\s-]+/).every((w) => /^[\p{Lu}\d]/u.test(w));

export const gameOfThronesDescription: CitationConfig = {
  entityLabel: "personnage",
  quoteLabel: "phrase",
  entities: gameOfThronesClassic.entities.flatMap(({ attrs, ...entity }) => {
    const character = byId.get(entity.id);
    if (!character || character.lead.length === 0) return [];
    const names = [entity.name, character.name, character.wiki, ...(entity.aliases ?? []).filter(isProperName)];
    return [
      {
        ...entity,
        quotes: [...character.lead].reverse().map((sentence) => redact(sentence, names)),
        hints: [
          { label: "Région", value: text(attrs.region) },
          { label: "Allégeance", value: text(attrs.allegeance) },
          { label: "1re saison", value: text(attrs.saison) },
        ],
      },
    ];
  }),
};
