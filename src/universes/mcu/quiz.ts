import { pickWrong } from "@/modes/quiz/rules";
import type { QuizConfig, QuizQuestion } from "@/modes/quiz/types";
import { CHARACTERS } from "./characters";
import { RESOLVED, type Resolved } from "./classique";

/*
 * Mode Quiz — Marvel Cinematic Universe.
 *
 * La plupart des questions sont fabriquées à partir des personnages (acteur,
 * premier film, espèce, groupes…), donc corrigées en même temps qu'eux
 * (overrides.ts). Quelques questions de culture générale sont écrites à la
 * main plus bas.
 *
 * Les `id` des questions sont stables : « type:personnage ».
 */

/** Les questions portent sur les personnages connus (pas ceux du mode hardcore). */
const known = RESOLVED.filter((r) => r.known);
const id = (slug: string, r: Resolved) => `${slug}:${r.character.id}`;
const pronoun = (r: Resolved) => (r.gender === "Féminin" ? "elle" : "il");
/** « Thor (film) » → « Thor ». */
const filmName = (title: string) => title.replace(/\s*\(film\)$/, "");
/** Tous les films, dans l'ordre de sortie (d'après les personnages). */
const FILMS = [...new Set(CHARACTERS.flatMap((c) => c.films))].sort(
  (a, b) => Math.min(...CHARACTERS.filter((c) => c.films.includes(a)).map((c) => c.firstYear)) - Math.min(...CHARACTERS.filter((c) => c.films.includes(b)).map((c) => c.firstYear)),
);

function actor(): QuizQuestion[] {
  const withActor = known.filter((r) => r.actor);
  return withActor.map((r) => {
    const q = id("acteur", r);
    const pool = withActor.filter((o) => o.gender === r.gender).map((o) => o.actor as string);
    const verb = r.gender === "Féminin" ? "l'actrice qui joue" : "l'acteur qui joue";
    return { id: q, prompt: `Qui est ${verb} ${r.name} ?`, answer: r.actor as string, wrong: pickWrong(pool, [r.actor as string], q) };
  });
}

/** « Dans quel film … apparaît-il pour la première fois ? » : les mauvaises réponses sont des films de la même époque. */
function firstFilm(): QuizQuestion[] {
  return known.map((r) => {
    const q = id("premier-film", r);
    const first = r.character.films[0];
    const i = FILMS.indexOf(first);
    const near = FILMS.slice(Math.max(0, i - 4), i + 5).filter((f) => f !== first);
    return {
      id: q,
      prompt: `Dans quel film ${r.name} apparaît-${pronoun(r)} pour la première fois ?`,
      answer: filmName(first),
      wrong: pickWrong(near.map(filmName), [filmName(first)], q),
    };
  });
}

function species(): QuizQuestion[] {
  const all = [...new Set(known.map((r) => r.species))].filter((s) => s !== "Inconnue" && s !== "Extraterrestre");
  return known.flatMap((r) => {
    if (r.species === "Humain" || !all.includes(r.species)) return [];
    const q = id("espece", r);
    return [{ id: q, prompt: `À quelle espèce appartient ${r.name} ?`, answer: r.species, wrong: pickWrong(all, [r.species], q) }];
  });
}

/** « Lequel de ces personnages … ? » : une question par personnage qui a la propriété, avec 3 qui ne l'ont pas. */
function which(slug: string, prompt: string, has: (r: Resolved) => boolean): QuizQuestion[] {
  return known.flatMap((r) => {
    if (!has(r)) return [];
    const q = id(slug, r);
    const others = known.filter((o) => !has(o)).map((o) => o.name);
    return [{ id: q, prompt, answer: r.name, wrong: pickWrong(others, [r.name], q) }];
  });
}

const inGroup = (group: string) => (r: Resolved) => r.groups.includes(group);

/** Culture générale, écrite à la main (à relire si un ami signale une erreur). */
const FACTS: QuizQuestion[] = [
  { id: "fait:premier-film", prompt: "Quel film a lancé le MCU en 2008 ?", answer: "Iron Man", wrong: ["L'Incroyable Hulk", "Thor", "Captain America : First Avenger"] },
  { id: "fait:pierres", prompt: "Combien y a-t-il de Pierres d'Infinité ?", answer: "6", wrong: ["4", "5", "7"] },
  { id: "fait:vormir", prompt: "Quelle Pierre d'Infinité est cachée sur Vormir ?", answer: "La Pierre de l'Âme", wrong: ["La Pierre du Temps", "La Pierre de l'Esprit", "La Pierre de la Réalité"] },
  { id: "fait:tesseract", prompt: "Quelle Pierre d'Infinité se cache dans le Tesseract ?", answer: "La Pierre de l'Espace", wrong: ["La Pierre du Pouvoir", "La Pierre de l'Âme", "La Pierre du Temps"] },
  { id: "fait:vision", prompt: "Quelle Pierre d'Infinité Vision porte-t-il sur le front ?", answer: "La Pierre de l'Esprit", wrong: ["La Pierre de la Réalité", "La Pierre de l'Espace", "La Pierre du Pouvoir"] },
  { id: "fait:mjolnir", prompt: "Comment s'appelle le marteau de Thor ?", answer: "Mjolnir", wrong: ["Stormbreaker", "Gungnir", "Jarnbjorn"] },
  { id: "fait:hache", prompt: "Comment s'appelle la hache que Thor fait forger dans Infinity War ?", answer: "Stormbreaker", wrong: ["Mjolnir", "Gungnir", "Hofund"] },
  { id: "fait:bouclier", prompt: "En quel métal est fait le bouclier de Captain America ?", answer: "Vibranium", wrong: ["Adamantium", "Uru", "Titane"] },
  { id: "fait:wakanda", prompt: "Quel pays T'Challa gouverne-t-il ?", answer: "Le Wakanda", wrong: ["La Sokovie", "La Latvérie", "Madripoor"] },
  { id: "fait:snap", prompt: "Quelle part des êtres vivants Thanos fait-il disparaître d'un claquement de doigts ?", answer: "La moitié", wrong: ["Un tiers", "Un quart", "Les trois quarts"] },
  { id: "fait:stan-lee", prompt: "Quel cocréateur de nombreux héros Marvel fait une apparition dans presque tous les films jusqu'en 2019 ?", answer: "Stan Lee", wrong: ["Jack Kirby", "Steve Ditko", "Kevin Feige"] },
  { id: "fait:groot", prompt: "Quelle est la seule phrase que prononce Groot ?", answer: "« Je s'appelle Groot »", wrong: ["« Je suis Groot »", "« Groot est là »", "« Moi, Groot »"] },
  { id: "fait:shield", prompt: "Qui dirige le S.H.I.E.L.D. dans les premiers films ?", answer: "Nick Fury", wrong: ["Phil Coulson", "Maria Hill", "Alexander Pierce"] },
  { id: "fait:hydra", prompt: "Quelle organisation s'est infiltrée au sein du S.H.I.E.L.D. ?", answer: "HYDRA", wrong: ["A.I.M.", "Les Dix Anneaux", "La Main"] },
  { id: "fait:shawarma", prompt: "Que propose Tony Stark de manger après la bataille de New York ?", answer: "Des shawarmas", wrong: ["Des pizzas", "Des burgers", "Des tacos"] },
];

export const mcuQuiz: QuizConfig = {
  questions: [
    ...actor(),
    ...firstFilm(),
    ...species(),
    ...which("avengers", "Lequel de ces personnages a été membre des Avengers ?", inGroup("Avengers")),
    ...which("shield", "Lequel de ces personnages a travaillé pour le S.H.I.E.L.D. ?", inGroup("S.H.I.E.L.D.")),
    ...which("hydra", "Lequel de ces personnages a été un agent d'HYDRA ?", inGroup("HYDRA")),
    ...which("gardiens", "Lequel de ces personnages fait partie des Gardiens de la galaxie ?", inGroup("Gardiens de la galaxie")),
    ...which("vivant", "Lequel de ces personnages est vivant dans sa dernière apparition ?", (r) => !r.dead),
    ...FACTS,
  ].filter((q) => q.wrong.length >= 3),
};
