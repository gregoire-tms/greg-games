import type { Entity } from "@/modes/classic/types";
import { pickWrong } from "@/modes/quiz/rules";
import type { QuizConfig, QuizQuestion } from "@/modes/quiz/types";
import { ARENAS, clashRoyaleClassic, RARITIES } from "./classique";
import { clashRoyaleZoom } from "./zoom";

/*
 * Mode Quiz — Clash Royale.
 *
 * La plupart des questions sont fabriquées à partir des données du mode
 * Classique (coût, rareté, arène, année, type, cible), donc corrigées en même
 * temps qu'elles (overrides.ts). Quelques questions de culture générale sont
 * écrites à la main plus bas.
 *
 * Les `id` des questions sont stables : « type:carte ».
 */

const cards = clashRoyaleClassic.entities;
const str = (e: Entity, key: string) => String(e.attrs[key]);
const num = (e: Entity, key: string) => Number(e.attrs[key]);
const targets = (e: Entity) => e.attrs.cible as readonly string[];
const quoted = (e: Entity) => `« ${e.name} »`;
/** Les nombres autour de `n` (pour des mauvaises réponses crédibles). */
const around = (n: number, min: number, max: number, spread = 3) =>
  Array.from({ length: spread * 2 + 1 }, (_, i) => n - spread + i).filter((v) => v >= min && v <= max && v !== n);
/** « Flèches : sort à 3 élixir, carte commune. » */
const summary = (e: Entity) => `${e.name} : ${str(e, "type").toLowerCase()} à ${str(e, "elixir")} élixir, carte ${str(e, "rarete").toLowerCase()}.`;

function cost(): QuizQuestion[] {
  return cards.map((e) => {
    const id = `cout:${e.id}`;
    const n = num(e, "elixir");
    return { id, prompt: `Combien d'élixir coûte la carte ${quoted(e)} ?`, answer: String(n), wrong: pickWrong(around(n, 1, 10).map(String), [], id) };
  });
}

function rarity(): QuizQuestion[] {
  return cards.map((e) => {
    const id = `rarete:${e.id}`;
    return { id, prompt: `Quelle est la rareté de la carte ${quoted(e)} ?`, answer: str(e, "rarete"), wrong: pickWrong(RARITIES, [str(e, "rarete")], id) };
  });
}

function arena(): QuizQuestion[] {
  return cards.map((e) => {
    const id = `arene:${e.id}`;
    const i = ARENAS.indexOf(str(e, "arene"));
    const wrong = pickWrong(around(i, 0, ARENAS.length - 1).map((j) => ARENAS[j]), [], id);
    return { id, prompt: `Où débloque-t-on la carte ${quoted(e)} ?`, answer: ARENAS[i], wrong };
  });
}

function year(): QuizQuestion[] {
  const last = Math.max(...cards.map((e) => num(e, "sortie")));
  // Les cartes du lancement (2016) sont trop nombreuses : « 2016 » deviendrait la réponse par défaut.
  return cards.flatMap((e) => {
    const n = num(e, "sortie");
    if (n <= 2016) return [];
    const id = `sortie:${e.id}`;
    return [{ id, prompt: `En quelle année la carte ${quoted(e)} est-elle sortie ?`, answer: String(n), wrong: pickWrong(around(n, 2016, last).map(String), [], id) }];
  });
}

/** « Laquelle de ces cartes … ? » : une question par carte qui a la propriété, avec 3 cartes qui ne l'ont pas. */
function which(slug: string, prompt: string, has: (e: Entity) => boolean, among: (e: Entity) => boolean = () => true): QuizQuestion[] {
  return cards.flatMap((e) => {
    if (!has(e)) return [];
    const id = `${slug}:${e.id}`;
    const others = cards.filter((o) => among(o) && !has(o)).map((o) => o.name);
    return [{ id, prompt, answer: e.name, wrong: pickWrong(others, [e.name], id), explanation: summary(e) }];
  });
}

const isTroop = (e: Entity) => str(e, "type") === "Troupe";

function whichCard(): QuizQuestion[] {
  const pictures = new Map(clashRoyaleZoom.entities.map((e) => [e.id, e.picture]));
  return cards.flatMap((e) => {
    const image = pictures.get(e.id);
    if (!image) return [];
    const id = `image:${e.id}`;
    // Des cartes du même type, pour ne pas deviner juste à la forme (sort / troupe).
    const others = cards.filter((o) => str(o, "type") === str(e, "type")).map((o) => o.name);
    return [{ id, prompt: "Quelle est cette carte ?", image, answer: e.name, wrong: pickWrong(others, [e.name], id) }];
  });
}

/** Culture générale, écrite à la main (à relire si un ami signale une erreur). */
const FACTS: QuizQuestion[] = [
  { id: "fait:studio", prompt: "Quel studio a créé Clash Royale ?", answer: "Supercell", wrong: ["King", "Rovio", "Niantic"] },
  { id: "fait:pays", prompt: "De quel pays vient Supercell ?", answer: "Finlande", wrong: ["Suède", "Norvège", "Danemark"] },
  { id: "fait:sortie", prompt: "En quelle année Clash Royale est-il sorti dans le monde entier ?", answer: "2016", wrong: ["2014", "2015", "2017"] },
  { id: "fait:deck", prompt: "Combien de cartes compte un deck de combat ?", answer: "8", wrong: ["6", "10", "12"] },
  { id: "fait:elixir-max", prompt: "Combien d'élixir peut-on accumuler au maximum pendant un combat ?", answer: "10", wrong: ["8", "9", "12"] },
  { id: "fait:tours", prompt: "Combien de tours chaque joueur défend-il au début d'un combat ?", answer: "3", wrong: ["1", "2", "4"] },
  { id: "fait:origine", prompt: "De quel autre jeu de Supercell viennent beaucoup des personnages de Clash Royale ?", answer: "Clash of Clans", wrong: ["Boom Beach", "Hay Day", "Brawl Stars"] },
  { id: "fait:couronnes", prompt: "Combien de couronnes rapporte la destruction de la tour du roi adverse ?", answer: "3", wrong: ["1", "2", "5"] },
  { id: "fait:gemmes", prompt: "Comment s'appelle la monnaie premium de Clash Royale ?", answer: "Les gemmes", wrong: ["Les rubis", "Les diamants", "Les cristaux"] },
  { id: "fait:duree", prompt: "Combien de temps dure un combat classique, sans les prolongations ?", answer: "3 minutes", wrong: ["2 minutes", "4 minutes", "5 minutes"] },
];

export const clashRoyaleQuiz: QuizConfig = {
  questions: [
    ...whichCard(),
    ...cost(),
    ...rarity(),
    ...arena(),
    ...year(),
    ...which("sort", "Laquelle de ces cartes est un sort ?", (e) => str(e, "type") === "Sort"),
    ...which("batiment", "Laquelle de ces cartes est un bâtiment ?", (e) => str(e, "type") === "Bâtiment"),
    ...which("champion", "Laquelle de ces cartes est un champion ?", (e) => str(e, "rarete") === "Champion"),
    ...which("cible-batiments", "Laquelle de ces troupes ne s'attaque qu'aux bâtiments ?", (e) => isTroop(e) && targets(e).includes("Bâtiments"), isTroop),
    ...which("cible-air", "Laquelle de ces troupes peut attaquer les unités aériennes ?", (e) => isTroop(e) && targets(e).includes("Air"), isTroop),
    ...FACTS,
  ].filter((q) => q.wrong.length >= 3),
};
