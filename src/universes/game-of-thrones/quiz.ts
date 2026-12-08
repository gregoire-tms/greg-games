import { pickWrong } from "@/modes/quiz/rules";
import type { QuizConfig, QuizQuestion } from "@/modes/quiz/types";
import { RESOLVED, type Resolved } from "./classique";

/*
 * Mode Quiz — Game of Thrones.
 *
 * La plupart des questions sont fabriquées à partir des personnages (acteur,
 * première saison, région, maison, mort ou vivant…), donc corrigées en même
 * temps qu'eux (overrides.ts). Quelques questions de culture générale sont
 * écrites à la main plus bas.
 *
 * Les `id` des questions sont stables : « type:personnage ».
 */

/** Les questions portent sur les personnages connus (pas ceux du mode hardcore). */
const known = RESOLVED.filter((r) => r.known);
const id = (slug: string, r: Resolved) => `${slug}:${r.character.id}`;
const pronoun = (r: Resolved) => (r.gender === "Féminin" ? "elle" : "il");
const firstSeason = (r: Resolved) => Math.min(...r.character.seasons);

const GREAT_HOUSES = ["Stark", "Lannister", "Targaryen", "Baratheon", "Greyjoy", "Tyrell", "Martell", "Tully", "Arryn", "Bolton", "Frey"];

function actor(): QuizQuestion[] {
  const withActor = known.filter((r) => r.actor);
  return withActor.map((r) => {
    const q = id("acteur", r);
    const pool = withActor.filter((o) => o.gender === r.gender).map((o) => o.actor as string);
    const verb = r.gender === "Féminin" ? "l'actrice qui joue" : "l'acteur qui joue";
    return { id: q, prompt: `Qui est ${verb} ${r.name} dans la série ?`, answer: r.actor as string, wrong: pickWrong(pool, [r.actor as string], q) };
  });
}

function season(): QuizQuestion[] {
  return known.map((r) => {
    const q = id("saison", r);
    const n = firstSeason(r);
    const near = [n - 2, n - 1, n + 1, n + 2, n + 3].filter((s) => s >= 1 && s <= 8);
    return {
      id: q,
      prompt: `Dans quelle saison ${r.name} apparaît-${pronoun(r)} pour la première fois ?`,
      answer: `Saison ${n}`,
      wrong: pickWrong(near.map((s) => `Saison ${s}`), [], q),
    };
  });
}

function region(): QuizQuestion[] {
  const regions = [...new Set(known.map((r) => r.region))].filter((g) => g !== "Inconnue" && g !== "Ailleurs");
  return known.flatMap((r) => {
    if (!regions.includes(r.region)) return [];
    const q = id("region", r);
    return [{ id: q, prompt: `De quelle région vient ${r.name} ?`, answer: r.region, wrong: pickWrong(regions, [r.region], q) }];
  });
}

/** « À quelle grande maison appartient Sansa Stark ? » : seulement quand il n'y en a qu'une. */
function house(): QuizQuestion[] {
  return known.flatMap((r) => {
    const houses = r.allegiances.filter((a) => GREAT_HOUSES.includes(a));
    if (houses.length !== 1) return [];
    const q = id("maison", r);
    return [{ id: q, prompt: `À quelle grande maison ${r.name} a-t-${pronoun(r)} prêté allégeance ?`, answer: houses[0], wrong: pickWrong(GREAT_HOUSES, houses, q) }];
  });
}

const RELIGIONS = ["Anciens Dieux", "Foi des Sept", "Maître de la Lumière", "Dieu Noyé", "Grand Étalon", "Dieu Multiface"];

function religion(): QuizQuestion[] {
  return known.flatMap((r) => {
    if (!RELIGIONS.includes(r.religion)) return [];
    const q = id("religion", r);
    return [{ id: q, prompt: `Quels dieux ${r.name} prie-t-${pronoun(r)} ?`, answer: r.religion, wrong: pickWrong(RELIGIONS, [r.religion], q) }];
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

const MOTTOS: [string, string][] = [
  ["Stark", "L'hiver vient"],
  ["Lannister", "Entendez-moi rugir !"],
  ["Targaryen", "Feu et sang"],
  ["Baratheon", "Nôtre est la fureur"],
  ["Greyjoy", "Nous ne semons pas"],
  ["Martell", "Insoumis, invaincus, intacts"],
  ["Tully", "Famille, devoir, honneur"],
  ["Arryn", "Aussi haut que l'honneur"],
];

function mottos(): QuizQuestion[] {
  return MOTTOS.map(([house, motto]) => {
    const q = `devise:${house.toLowerCase()}`;
    return { id: q, prompt: `Quelle maison a pour devise « ${motto} » ?`, answer: `Maison ${house}`, wrong: pickWrong(MOTTOS.map(([h]) => `Maison ${h}`), [`Maison ${house}`], q) };
  });
}

/** Culture générale, écrite à la main (à relire si un ami signale une erreur). */
const FACTS: QuizQuestion[] = [
  { id: "fait:auteur", prompt: "Qui a écrit les romans adaptés dans Game of Thrones ?", answer: "George R. R. Martin", wrong: ["J. R. R. Tolkien", "Robert Jordan", "Brandon Sanderson"] },
  { id: "fait:romans", prompt: "Comment s'appelle en français la saga de romans adaptée dans la série ?", answer: "Le Trône de fer", wrong: ["La Roue du temps", "Les Rois maudits", "La Belgariade"] },
  { id: "fait:chaine", prompt: "Sur quelle chaîne américaine la série a-t-elle été diffusée ?", answer: "HBO", wrong: ["AMC", "Netflix", "Showtime"] },
  { id: "fait:debut", prompt: "En quelle année la série a-t-elle commencé ?", answer: "2011", wrong: ["2009", "2013", "2015"] },
  { id: "fait:saisons", prompt: "Combien de saisons compte la série ?", answer: "8", wrong: ["6", "7", "10"] },
  { id: "fait:capitale", prompt: "Comment s'appelle la capitale des Sept Couronnes ?", answer: "Port-Réal", wrong: ["Winterfell", "Castral Roc", "Vivesaigues"] },
  { id: "fait:noces", prompt: "Comment appelle-t-on le massacre des Stark au mariage d'Edmure Tully ?", answer: "Les Noces pourpres", wrong: ["Les Noces violettes", "La Nuit rouge", "Le Festin des corbeaux"] },
  { id: "fait:dragons", prompt: "Combien de dragons Daenerys fait-elle éclore ?", answer: "3", wrong: ["2", "4", "5"] },
  { id: "fait:dragon-mort", prompt: "Lequel des dragons de Daenerys est tué puis ramené à la vie par le Roi de la Nuit ?", answer: "Viserion", wrong: ["Drogon", "Rhaegal", "Balerion"] },
  { id: "fait:loup-jon", prompt: "Comment s'appelle le loup-garou de Jon Snow ?", answer: "Fantôme", wrong: ["Nymeria", "Été", "Broussaille"] },
  { id: "fait:epee-jon", prompt: "Comment s'appelle l'épée en acier valyrien de Jon Snow ?", answer: "Grand-Griffe", wrong: ["Glace", "Aiguille", "Orage"] },
  { id: "fait:epee-arya", prompt: "Comment s'appelle l'épée d'Arya Stark ?", answer: "Aiguille", wrong: ["Grand-Griffe", "Épine", "Dard"] },
  { id: "fait:mur", prompt: "Quel ordre garde le Mur au nord de Westeros ?", answer: "La Garde de Nuit", wrong: ["La Garde Royale", "Les Immaculés", "La Compagnie Dorée"] },
  { id: "fait:hodor", prompt: "D'où vient le nom de Hodor ?", answer: "De « Hold the door » (« retiens la porte »)", wrong: ["De son village natal", "Du nom de son père", "D'un juron du Nord"] },
  { id: "fait:continent", prompt: "Comment s'appelle le continent à l'est de Westeros ?", answer: "Essos", wrong: ["Sothoryos", "Ulthos", "Valyria"] },
];

export const gameOfThronesQuiz: QuizConfig = {
  questions: [
    ...actor(),
    ...season(),
    ...region(),
    ...house(),
    ...religion(),
    ...which("vivant", "Lequel de ces personnages est encore en vie à la fin de la série ?", (r) => !r.dead),
    ...which("garde-de-nuit", "Lequel de ces personnages a été membre de la Garde de Nuit ?", (r) => r.allegiances.includes("Garde de Nuit")),
    ...which("garde-royale", "Lequel de ces personnages a été membre de la Garde Royale ?", (r) => r.allegiances.includes("Garde Royale")),
    ...mottos(),
    ...FACTS,
  ].filter((q) => q.wrong.length >= 3),
};
