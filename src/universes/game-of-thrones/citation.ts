import type { AttributeValue } from "@/modes/classic/types";
import { redact } from "@/modes/citation/redact";
import type { CitationConfig } from "@/modes/citation/types";
import { CHARACTERS } from "./characters";
import { gameOfThronesClassic } from "./classique";

/*
 * Mode Citation — Game of Thrones.
 *
 * On devine qui prononce la réplique mise en exergue en tête de sa page sur le
 * Wiki Game of Thrones (seulement quand c'est lui qui la dit). Les mots de son
 * nom sont masqués ; les ratés dévoilent ensuite des indices.
 */

const byId = new Map(CHARACTERS.map((c) => [c.id, c]));
const text = (v: AttributeValue) => (Array.isArray(v) ? v.join(", ") : String(v));
/** Les noms propres à masquer (pas les surnoms faits de mots courants). */
const isProperName = (alias: string) => alias.split(/[\s-]+/).every((w) => /^[\p{Lu}\d]/u.test(w));

export const gameOfThronesCitation: CitationConfig = {
  entityLabel: "personnage",
  entities: gameOfThronesClassic.entities.flatMap(({ attrs, ...entity }) => {
    const character = byId.get(entity.id);
    if (!character?.quote) return [];
    const names = [entity.name, character.name, character.wiki, ...(entity.aliases ?? []).filter(isProperName)];
    return [
      {
        ...entity,
        quotes: [redact(character.quote, names)],
        hints: [
          { label: "Région", value: text(attrs.region) },
          { label: "Allégeance", value: text(attrs.allegeance) },
          { label: "1re saison", value: text(attrs.saison) },
        ],
      },
    ];
  }),
};
