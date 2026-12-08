/** Ce qu'on devine (« personnage », « carte »…), accordé pour les phrases des jeux. */
export interface Noun {
  word: string;
  /** « le personnage », « la carte », « l'arme » */
  the: string;
  /** « un personnage », « une carte » */
  a: string;
  /** « du personnage », « de la carte », « de l'arme » */
  ofThe: string;
  /** « d'un personnage », « d'une carte » */
  ofA: string;
  /** « aucun personnage », « aucune carte » */
  none: string;
}

export function noun(word: string, feminine = false): Noun {
  const elided = /^[aeiouyhâàéèêîïôû]/i.test(word);
  return {
    word,
    the: elided ? `l'${word}` : `${feminine ? "la" : "le"} ${word}`,
    a: `${feminine ? "une" : "un"} ${word}`,
    ofThe: elided ? `de l'${word}` : feminine ? `de la ${word}` : `du ${word}`,
    ofA: `d'${feminine ? "une" : "un"} ${word}`,
    none: `${feminine ? "aucune" : "aucun"} ${word}`,
  };
}

/** « une carte » → « Une carte ». */
export const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
