import type { AttributeValue } from "@/modes/classic/types";
import { redact } from "@/modes/citation/redact";
import type { CitationConfig } from "@/modes/citation/types";
import { CHARACTERS } from "./characters";
import { mcuClassic } from "./classique";

/*
 * Mode Description — Marvel Cinematic Universe.
 *
 * On devine le personnage d'après les premières phrases de sa page sur le
 * wiki, où les mots de son nom (et de ses noms de code) sont masqués. On
 * commence par la dernière phrase, souvent la moins évidente.
 */

const byId = new Map(CHARACTERS.map((c) => [c.id, c]));
const text = (v: AttributeValue) => (Array.isArray(v) ? v.join(", ") : String(v));
/** Les noms propres à masquer (pas les surnoms faits de mots courants). */
const isProperName = (alias: string) => alias.split(/[\s-]+/).every((w) => /^[\p{Lu}\d]/u.test(w));

export const mcuDescription: CitationConfig = {
  entityLabel: "personnage",
  quoteLabel: "phrase",
  entities: mcuClassic.entities.flatMap(({ attrs, ...entity }) => {
    const character = byId.get(entity.id);
    if (!character || character.lead.length === 0) return [];
    const names = [entity.name, character.name, character.wiki, ...(entity.aliases ?? []).filter(isProperName)];
    return [
      {
        ...entity,
        quotes: [...character.lead].reverse().map((sentence) => redact(sentence, names)),
        hints: [
          { label: "Espèce", value: text(attrs.espece) },
          { label: "Groupes", value: text(attrs.groupes) },
          { label: "1er film", value: text(attrs.apparition) },
        ],
      },
    ];
  }),
};
