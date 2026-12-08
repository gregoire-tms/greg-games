import { pickWrong } from "@/modes/quiz/rules";
import type { QuizConfig, QuizQuestion } from "@/modes/quiz/types";
import { HOUSES } from "./characters";
import { BOOKS, RESOLVED, type Resolved } from "./classique";

/*
 * Mode Quiz — Harry Potter.
 *
 * La plupart des questions sont fabriquées à partir des personnages (maison,
 * sang, premier tome, interprète, patronus, famille…), donc corrigées en même
 * temps qu'eux (overrides.ts). Quelques questions de culture générale sont
 * écrites à la main plus bas.
 *
 * Les `id` des questions sont stables : « type:personnage ».
 */

/** Les questions portent sur les personnages connus (pas ceux du mode hardcore). */
const known = RESOLVED.filter((r) => !r.minor);
const byWiki = new Map(RESOLVED.map((r) => [r.character.wiki, r]));
const id = (slug: string, r: Resolved) => `${slug}:${r.character.id}`;
/** « il » ou « elle ». */
const pronoun = (r: Resolved) => (r.gender === "Féminin" ? "elle" : "il");
const bookLabel = (n: number) => `Tome ${n} : ${BOOKS[n - 1]}`;

function house(): QuizQuestion[] {
  return known.flatMap((r) => {
    const h = r.house;
    if (!(HOUSES as readonly string[]).includes(h)) return [];
    return [{ id: id("maison", r), prompt: `Dans quelle maison de Poudlard était ${r.name} ?`, answer: h, wrong: HOUSES.filter((o) => o !== h) }];
  });
}

function blood(): QuizQuestion[] {
  const statuses = ["Sang-Pur", "Sang-Mêlé", "Né-Moldu", "Moldu", "Cracmol"];
  return known.flatMap((r) => {
    if (!statuses.includes(r.status) || r.species !== "Humain") return [];
    const q = id("sang", r);
    // Un Moldu ou un Cracmol se devinerait : on garde les choix « sorciers » plus Moldu.
    const pool = statuses.filter((s) => s !== "Cracmol" || r.status === "Cracmol");
    return [{ id: q, prompt: `Quel est le statut du sang de ${r.name} ?`, answer: r.status, wrong: pickWrong(pool, [r.status], q) }];
  });
}

function firstBook(): QuizQuestion[] {
  return known.map((r) => {
    const q = id("tome", r);
    const near = [r.firstBook - 2, r.firstBook - 1, r.firstBook + 1, r.firstBook + 2, r.firstBook + 3].filter((n) => n >= 1 && n <= 7);
    const wrong = pickWrong(near.map(bookLabel), [], q);
    return { id: q, prompt: `Dans quel tome ${r.name} apparaît-${pronoun(r)} (ou est-${pronoun(r)} cité${r.gender === "Féminin" ? "e" : ""}) pour la première fois ?`, answer: bookLabel(r.firstBook), wrong };
  });
}

function actor(): QuizQuestion[] {
  const humans = known.filter((r) => r.actor && r.species !== "Créature");
  return humans.map((r) => {
    const q = id("acteur", r);
    const pool = humans.filter((o) => o.gender === r.gender).map((o) => o.actor as string);
    const verb = r.gender === "Féminin" ? "l'actrice qui joue" : "l'acteur qui joue";
    return { id: q, prompt: `Qui est ${verb} ${r.name} dans les films ?`, answer: r.actor as string, wrong: pickWrong(pool, [r.actor as string], q) };
  });
}

function patronus(): QuizQuestion[] {
  const withPatronus = known.filter((r) => r.patronus && r.patronus.length <= 30);
  const pool = withPatronus.map((r) => r.patronus as string);
  return withPatronus.map((r) => {
    const q = id("patronus", r);
    return { id: q, prompt: `Quelle forme prend le Patronus de ${r.name} ?`, answer: r.patronus as string, wrong: pickWrong(pool, [r.patronus as string], q) };
  });
}

const RELATIONS: Record<string, { label: string; gender: "Masculin" | "Féminin" }> = {
  père: { label: "le père", gender: "Masculin" },
  mère: { label: "la mère", gender: "Féminin" },
  époux: { label: "l'époux", gender: "Masculin" },
  mari: { label: "le mari", gender: "Masculin" },
  épouse: { label: "l'épouse", gender: "Féminin" },
  femme: { label: "la femme", gender: "Féminin" },
};

/** « Qui est la mère de Drago Malefoy ? » : seulement si le parent est un personnage du jeu. */
function family(): QuizQuestion[] {
  return known.flatMap((r) =>
    r.character.family.flatMap((f) => {
      const relation = RELATIONS[f.relation];
      const other = byWiki.get(f.name);
      if (!relation || !other) return [];
      const q = `famille:${r.character.id}:${f.relation}`;
      const pool = known.filter((o) => o.gender === relation.gender && o.species === "Humain" && o !== r).map((o) => o.name);
      return [{ id: q, prompt: `Qui est ${relation.label} de ${r.name} ?`, answer: other.name, wrong: pickWrong(pool, [other.name], q) }];
    }),
  );
}

/** Une ligne pour l'explication : « Severus Rogue : Serpentard, Sang-Mêlé, Ordre du Phénix, Mangemorts. » */
const summary = (r: Resolved) =>
  `${r.name} : ${[r.species !== "Humain" ? r.species : null, (HOUSES as readonly string[]).includes(r.house) ? r.house : null, ...r.groups].filter(Boolean).join(", ")}.`;

/** « Lequel de ces personnages … ? » : une question par personnage qui a la propriété, avec 3 qui ne l'ont pas. */
function which(slug: string, prompt: string, has: (r: Resolved) => boolean, among: (r: Resolved) => boolean = () => true): QuizQuestion[] {
  return known.flatMap((r) => {
    if (!has(r)) return [];
    const q = id(slug, r);
    const others = known.filter((o) => among(o) && !has(o)).map((o) => o.name);
    return [{ id: q, prompt, answer: r.name, wrong: pickWrong(others, [r.name], q), explanation: summary(r) }];
  });
}

const human = (r: Resolved) => r.species === "Humain";
const inGroup = (group: string) => (r: Resolved) => r.groups.includes(group);

/** Culture générale, écrite à la main (à relire si un ami signale une erreur). */
const FACTS: QuizQuestion[] = [
  { id: "fait:autrice", prompt: "Qui a écrit la saga Harry Potter ?", answer: "J. K. Rowling", wrong: ["Stephenie Meyer", "Suzanne Collins", "Philip Pullman"] },
  { id: "fait:traducteur", prompt: "Qui a traduit les romans en français ?", answer: "Jean-François Ménard", wrong: ["Daniel Pennac", "Pierre Bottero", "Erik L'Homme"] },
  { id: "fait:voie", prompt: "De quelle voie part le Poudlard Express à la gare de King's Cross ?", answer: "Voie 9 ¾", wrong: ["Voie 7 ½", "Voie 9 ½", "Voie 10 ¾"] },
  { id: "fait:banque", prompt: "Comment s'appelle la banque des sorciers ?", answer: "Gringotts", wrong: ["Fleury et Bott", "Barjow et Beurk", "Ollivander"] },
  { id: "fait:village", prompt: "Comment s'appelle le village sorcier près de Poudlard ?", answer: "Pré-au-Lard", wrong: ["Godric's Hollow", "Loutry Ste Chaspoule", "Little Whinging"] },
  { id: "fait:journal", prompt: "Comment s'appelle le principal journal des sorciers ?", answer: "La Gazette du sorcier", wrong: ["Le Chicaneur", "Sorcière Hebdo", "Le Mercure magique"] },
  { id: "fait:prison", prompt: "Comment s'appelle la prison des sorciers ?", answer: "Azkaban", wrong: ["Durmstrang", "Gringotts", "Le Terrier"] },
  { id: "fait:desarmer", prompt: "Quel sortilège désarme l'adversaire ?", answer: "Expelliarmus", wrong: ["Stupéfix", "Expecto Patronum", "Wingardium Leviosa"] },
  { id: "fait:impardonnables", prompt: "Lequel de ces sorts n'est pas un Sortilège Impardonnable ?", answer: "Sectumsempra", wrong: ["Avada Kedavra", "Endoloris", "Impero"] },
  { id: "fait:poste", prompt: "À quel poste Harry joue-t-il au Quidditch ?", answer: "Attrapeur", wrong: ["Gardien", "Poursuiveur", "Batteur"] },
  { id: "fait:vif-or", prompt: "Combien de points rapporte la capture du Vif d'or ?", answer: "150", wrong: ["50", "100", "200"] },
  { id: "fait:reliques", prompt: "Laquelle de ces choses n'est pas une Relique de la Mort ?", answer: "Le Retourneur de Temps", wrong: ["La Baguette de sureau", "La Pierre de résurrection", "La Cape d'invisibilité"] },
  { id: "fait:cicatrice", prompt: "Quelle forme a la cicatrice de Harry ?", answer: "Un éclair", wrong: ["Une étoile", "Un croissant de lune", "Une croix"] },
  { id: "fait:adresse", prompt: "Où habitent les Dursley ?", answer: "4, Privet Drive", wrong: ["12, square Grimmaurd", "Le Terrier", "Impasse du Tisseur"] },
  { id: "fait:quartier-general", prompt: "Où se trouve le quartier général de l'Ordre du Phénix dans le tome 5 ?", answer: "12, square Grimmaurd", wrong: ["Le Terrier", "La Tête de Sanglier", "Le Chaudron Baveur"] },
  { id: "fait:boutique", prompt: "Comment s'appelle la boutique de farces et attrapes de Fred et George ?", answer: "Weasley, Farces pour sorciers facétieux", wrong: ["Zonko", "Honeydukes", "Gaichiffon"] },
  { id: "fait:horcruxes", prompt: "En combien de morceaux Voldemort voulait-il diviser son âme ?", answer: "7", wrong: ["3", "5", "9"] },
  { id: "fait:miroir", prompt: "Comment s'appelle le miroir qui montre le désir le plus profond ?", answer: "Le miroir du Riséd", wrong: ["Le miroir à double sens", "Le miroir des Ombres", "Le miroir de Morgane"] },
  { id: "fait:tournoi", prompt: "Combien d'écoles participent au Tournoi des Trois Sorciers ?", answer: "3", wrong: ["2", "4", "5"] },
  { id: "fait:premier-livre", prompt: "En quelle année est paru le premier tome en anglais ?", answer: "1997", wrong: ["1995", "1999", "2001"] },
];

export const harryPotterQuiz: QuizConfig = {
  questions: [
    ...house(),
    ...blood(),
    ...firstBook(),
    ...actor(),
    ...patronus(),
    ...family(),
    ...which("mangemort", "Lequel de ces personnages est (ou a été) un Mangemort ?", inGroup("Mangemorts"), human),
    ...which("ordre", "Lequel de ces personnages est membre de l'Ordre du Phénix ?", inGroup("Ordre du Phénix"), human),
    ...which("armee", "Lequel de ces personnages fait partie de l'Armée de Dumbledore ?", inGroup("Armée de Dumbledore"), human),
    ...which("ministere", "Lequel de ces personnages a travaillé au ministère de la Magie ?", inGroup("Ministère de la Magie"), human),
    ...which("fantome", "Lequel de ces personnages est un fantôme ?", (r) => r.species === "Fantôme"),
    ...FACTS,
  ].filter((q) => q.wrong.length >= 3),
};
