import { redact } from "@/modes/citation/redact";
import type { CitationConfig } from "@/modes/citation/types";
import { PLACES } from "./places";

/*
 * Mode Description — Outer Wilds.
 *
 * On devine le lieu (planète, lune, station, lieu de l'Étranger…) d'après les
 * premières phrases de sa page sur le Wiki Outer Wilds français, où les mots de
 * son nom sont masqués. On commence par la dernière phrase, souvent la moins
 * évidente. Indices : le type de lieu, puis s'il vient de l'extension.
 */

export const outerWildsDescription: CitationConfig = {
  entityLabel: "lieu",
  quoteLabel: "phrase",
  entities: PLACES.map((p) => {
    const bare = p.name.replace(/^(?:Les\s+|Le\s+|La\s+|L')/i, "");
    return {
      id: p.id,
      name: p.name,
      aliases: bare !== p.name ? [bare] : [],
      quotes: [...p.lead].reverse().map((sentence) => redact(sentence, [p.name, p.wiki])),
      hints: [
        { label: "Type", value: p.type },
        { label: "Jeu", value: p.echoes ? "Extension Echoes of the Eye" : "Jeu de base" },
      ],
    };
  }),
};
