import { MASK, redact } from "@/modes/citation/redact";
import type { CitationConfig } from "@/modes/citation/types";
import { PICTOS } from "./data";

/*
 * Mode Description — Clair Obscur : Expedition 33.
 *
 * On devine le Picto d'après son effet dans le jeu (Wiki Clair Obscur
 * français), où les mots de son nom sont masqués. Indices : les statistiques
 * qu'il augmente, son coût en Lumina, puis la zone où on le trouve.
 */

/** Au moins 5 mots visibles une fois le nom masqué, sinon l'effet ne dit plus rien. */
const visibleWords = (text: string) =>
  text
    .replaceAll(MASK, " ")
    .split(/\s+/)
    .filter((w) => /\p{L}/u.test(w)).length;

const pictos = PICTOS.map((p) => ({ ...p, quote: redact(p.effect, [p.name, ...(p.english ? [p.english] : [])]) })).filter(
  (p) => visibleWords(p.quote) >= 5,
);

export const clairObscurDescription: CitationConfig = {
  entityLabel: "Picto",
  quoteLabel: "effet",
  entities: pictos.map((p) => ({
    id: p.id,
    name: p.name,
    aliases: p.english ? [p.english] : [],
    quotes: [p.quote],
    hints: [
      ...(p.stats.length > 0 ? [{ label: "Statistiques", value: p.stats.join(", ") }] : []),
      ...(p.lumina ? [{ label: "Lumina", value: `${p.lumina} points` }] : []),
      ...(p.zone ? [{ label: "Zone", value: p.zone }] : []),
    ],
  })),
};
