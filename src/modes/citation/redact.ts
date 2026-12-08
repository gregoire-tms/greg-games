import { normalize } from "@/modes/shared/search";

/** Ce qui remplace un mot masqué. */
export const MASK = "[…]";

const STOPWORDS = new Set(["le", "la", "les", "de", "du", "des", "au", "aux", "et", "en", "un", "une", "the", "of", "and"]);

/** « gobelins » et « gobelin », « bébés » et « bébé » : même racine. */
function stem(word: string): string {
  const s = word.replace(/(es|s|x|e)$/, "");
  return s.length >= 3 ? s : word;
}

/**
 * Masque dans `text` les mots des noms donnés, pour qu'un texte (description,
 * réplique…) ne donne pas la réponse : « Le molosse de lave est… » →
 * « Le […] de […] est… ». Insensible aux accents, à la casse et au pluriel.
 */
export function redact(text: string, names: readonly string[]): string {
  const banned = new Set(
    names
      .flatMap((n) => normalize(n).split(" "))
      .filter((w) => w.length >= 3 && !STOPWORDS.has(w))
      .map(stem),
  );
  const masked = text.replace(/[\p{L}\p{N}]+/gu, (word) => (banned.has(stem(normalize(word))) ? MASK : word));
  // « […]-[…] » (électro-géant) ou « […] […] » : un seul masque.
  return masked.replace(/\[…\](?:[\s-]+\[…\])+/g, MASK);
}
