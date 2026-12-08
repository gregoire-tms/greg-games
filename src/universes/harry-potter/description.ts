import type { AttributeValue } from "@/modes/classic/types";
import { redact } from "@/modes/citation/redact";
import type { CitationConfig } from "@/modes/citation/types";
import { CHARACTERS } from "./characters";
import { harryPotterClassic } from "./classique";

/*
 * Mode Description — Harry Potter.
 *
 * On devine le personnage d'après les premières phrases de sa page sur le
 * Wiki Harry Potter, où les mots de son nom sont masqués (« […] est un elfe
 * de maison contraint à servir la famille Malefoy. »). On commence par la
 * dernière phrase, souvent la moins évidente ; chaque série d'essais ratés en
 * dévoile une autre, jusqu'à la première, puis des indices.
 */

const leads = new Map(CHARACTERS.map((c) => [c.id, c]));
const text = (v: AttributeValue) => (Array.isArray(v) ? v.join(", ") : String(v));
/** Les noms propres à masquer (pas les surnoms faits de mots courants : « Monsieur le Grand Directeur »). */
const isProperName = (alias: string) => alias.split(/[\s-]+/).every((w) => /^[\p{Lu}\d]/u.test(w));

export const harryPotterDescription: CitationConfig = {
  entityLabel: "personnage",
  quoteLabel: "phrase",
  entities: harryPotterClassic.entities.flatMap(({ attrs, ...entity }) => {
    const character = leads.get(entity.id);
    if (!character || character.lead.length === 0) return [];
    const names = [entity.name, character.name, character.wiki, ...(entity.aliases ?? []).filter(isProperName)];
    return [
      {
        ...entity,
        quotes: [...character.lead].reverse().map((sentence) => redact(sentence, names)),
        hints: [
          { label: "Espèce", value: text(attrs.espece) },
          { label: "Maison", value: text(attrs.maison) },
          { label: "Apparition", value: text(attrs.apparition) },
        ],
      },
    ];
  }),
};
