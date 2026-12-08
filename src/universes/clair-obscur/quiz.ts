import { pickWrong } from "@/modes/quiz/rules";
import type { QuizConfig, QuizQuestion } from "@/modes/quiz/types";
import { RESOLVED } from "./classique";
import { ELEMENTS, PICTOS } from "./data";

/*
 * Mode Quiz — Clair Obscur : Expedition 33.
 *
 * Questions fabriquées à partir des Nevrons (faiblesses, zones des boss) et
 * des Pictos (où les trouver), plus des questions sur l'histoire écrites à la
 * main.
 *
 * Les `id` des questions sont stables : « type:sujet ».
 */

const normal = RESOLVED.filter((r) => !r.chromatic);
const ZONES = [...new Set(RESOLVED.flatMap((r) => r.zones))];

/** « Quel élément est le point faible de… ? » : seulement les Nevrons qui n'en ont qu'un. */
function weakness(): QuizQuestion[] {
  return normal
    .filter((r) => r.weaknesses.length === 1)
    .map((r) => {
      const id = `faiblesse:${r.nevron.id}`;
      const answer = r.weaknesses[0];
      return {
        id,
        prompt: `Quel élément est le point faible de ${r.name} ?`,
        answer,
        wrong: pickWrong(ELEMENTS, [answer, ...r.resistances], id),
        explanation: r.resistances.length > 0 ? `${r.name} résiste en revanche à : ${r.resistances.join(", ")}.` : undefined,
      };
    });
}

/** « Où affronte-t-on… ? » : les boss qu'on ne combat que dans une zone. */
function bossZone(): QuizQuestion[] {
  return normal
    .filter((r) => r.type !== "Nevron" && r.zones.length === 1)
    .map((r) => {
      const id = `zone:${r.nevron.id}`;
      return { id, prompt: `Dans quelle zone affronte-t-on ${r.name} ?`, answer: r.zones[0], wrong: pickWrong(ZONES, r.zones, id) };
    });
}

/** « Où trouve-t-on le Picto… ? » */
function pictoZone(): QuizQuestion[] {
  const zones = [...new Set(PICTOS.flatMap((p) => (p.zone ? [p.zone] : [])))];
  return PICTOS.filter((p) => p.zone && p.zone !== "Continent").map((p) => {
    const id = `picto:${p.id}`;
    return {
      id,
      prompt: `Où trouve-t-on le Picto « ${p.name} » ?`,
      answer: p.zone as string,
      wrong: pickWrong(zones, [p.zone as string, "Continent"], id),
      explanation: p.effect,
    };
  });
}

/** La mécanique de combat propre à chaque personnage (noms du wiki français). */
const MECHANICS: readonly { id: string; prompt: string; answer: string }[] = [
  { id: "surcharge", prompt: "Quel personnage accumule des charges pour déclencher une Surcharge ?", answer: "Gustave" },
  { id: "pigments", prompt: "Quel personnage combine des pigments (feu, glace, foudre, terre, clair) ?", answer: "Lune" },
  { id: "postures", prompt: "Quel personnage alterne entre les postures offensive, défensive et virtuose ?", answer: "Maelle" },
  { id: "presage", prompt: "Quel personnage joue avec le Présage et les charges de Soleil et de Lune ?", answer: "Sciel" },
  { id: "perfection", prompt: "Quel personnage gagne en Perfection, du rang D au rang S ?", answer: "Verso" },
  { id: "masques", prompt: "Quel personnage change de masque (agile, brutal, occulte…) selon ses techniques ?", answer: "Monoco" },
];
const PARTY = MECHANICS.map((m) => m.answer);

function mechanics(): QuizQuestion[] {
  return MECHANICS.map((m) => {
    const id = `mecanique:${m.id}`;
    return { id, prompt: m.prompt, answer: m.answer, wrong: pickWrong(PARTY, [m.answer], id) };
  });
}

const FACTS: QuizQuestion[] = [
  // Lumière et le Gommage
  { id: "fait:peintresse", prompt: "Qui peint chaque année un nombre sur le Monolithe ?", answer: "La Peintresse", wrong: ["Renoir", "Le Conservateur", "Verso"] },
  {
    id: "fait:gommage",
    prompt: "Comment appelle-t-on la disparition des habitants qui ont l'âge peint sur le Monolithe ?",
    answer: "Le Gommage",
    wrong: ["L'Effacement", "Le Grand Oubli", "La Dissolution"],
  },
  { id: "fait:nombre", prompt: "Quel nombre la Peintresse peint-elle sur le Monolithe au début du jeu ?", answer: "33", wrong: ["34", "32", "100"] },
  { id: "fait:ville", prompt: "Comment s'appelle la ville d'où partent les expéditions ?", answer: "Lumière", wrong: ["Clairval", "Montmartre", "Belle-Rive"] },
  { id: "fait:sophie", prompt: "Quel membre de l'expédition dit adieu à son ex-compagne Sophie lors du Gommage du prologue ?", answer: "Gustave", wrong: ["Verso", "Lune", "Sciel"] },

  // L'expédition
  { id: "fait:bras", prompt: "Quel membre de l'expédition a un bras mécanique ?", answer: "Gustave", wrong: ["Lune", "Sciel", "Verso"] },
  { id: "fait:maelle-age", prompt: "Quel âge a Maelle au début de l'expédition ?", answer: "16 ans", wrong: ["14 ans", "18 ans", "21 ans"] },
  { id: "fait:tuteur", prompt: "De qui Gustave est-il le tuteur ?", answer: "Maelle", wrong: ["Lune", "Sciel", "Emma"] },
  { id: "fait:rapiere", prompt: "Quel membre de l'expédition se bat à la rapière ?", answer: "Maelle", wrong: ["Lune", "Sciel", "Gustave"] },
  { id: "fait:erudite", prompt: "Quelle érudite de l'expédition manie la magie élémentaire ?", answer: "Lune", wrong: ["Sciel", "Maelle", "Clea"] },
  { id: "fait:monoco", prompt: "À quel peuple appartient Monoco ?", answer: "Les Gestrals", wrong: ["Les Nevrons", "Les Peintres", "Les Écrivains"] },
  { id: "fait:pieds", prompt: "Que récupère Monoco sur les Nevrons vaincus pour apprendre leurs techniques ?", answer: "Leurs pieds", wrong: ["Leurs masques", "Leurs cornes", "Leurs yeux"] },
  { id: "fait:esquie", prompt: "Quelle créature géante et joviale sert de monture à l'expédition ?", answer: "Esquie", wrong: ["Monoco", "Golgra", "Noco"] },
  { id: "fait:golgra", prompt: "Qui dirige le Village des Gestrals ?", answer: "Golgra", wrong: ["Monoco", "Noco", "Esquie"] },
  { id: "fait:nevrons", prompt: "Comment s'appellent les créatures hostiles qui peuplent le Continent ?", answer: "Les Nevrons", wrong: ["Les Chromas", "Les Pictos", "Les Gommés"] },

  // Les Dessendre (spoilers)
  { id: "fait:gustave-mort", prompt: "Qui tue Gustave à la fin de l'Acte I ?", answer: "Renoir", wrong: ["Verso", "La Peintresse", "Clea"] },
  { id: "fait:verso-rejoint", prompt: "Qui rejoint l'expédition juste après la mort de Gustave ?", answer: "Verso", wrong: ["Monoco", "Esquie", "Sciel"] },
  { id: "fait:famille", prompt: "Quel est le nom de famille de Renoir, Aline, Clea, Verso et Alicia ?", answer: "Dessendre", wrong: ["Delacroix", "Desmarais", "Duplessis"] },
  { id: "fait:maelle", prompt: "Qui est réellement Maelle ?", answer: "Alicia Dessendre", wrong: ["Clea Dessendre", "Aline Dessendre", "Sophie"] },
  { id: "fait:aline", prompt: "Qui se cache sous les traits de la Peintresse ?", answer: "Aline Dessendre", wrong: ["Clea Dessendre", "Alicia Dessendre", "Sophie"] },
  { id: "fait:tableau", prompt: "Qui a peint le Tableau dans lequel vivent les habitants de Lumière ?", answer: "Verso Dessendre", wrong: ["Aline Dessendre", "Renoir Dessendre", "Clea Dessendre"] },
  {
    id: "fait:incendie",
    prompt: "Comment le vrai Verso Dessendre est-il mort ?",
    answer: "Dans l'incendie du manoir familial",
    wrong: ["Lors d'une expédition", "Gommé par la Peintresse", "Dans un duel contre Renoir"],
  },
  { id: "fait:paris", prompt: "Dans quelle ville se trouvait le manoir des Dessendre ?", answer: "Paris", wrong: ["Lyon", "Marseille", "Bordeaux"] },
  { id: "fait:ecrivains", prompt: "Quels rivaux des Peintres ont mis le feu au manoir des Dessendre ?", answer: "Les Écrivains", wrong: ["Les Sculpteurs", "Les Musiciens", "Les Gestrals"] },

  // Le jeu
  { id: "fait:pictos", prompt: "Comment s'appellent les objets qu'on équipe pour obtenir des effets passifs ?", answer: "Les Pictos", wrong: ["Les Chromas", "Les Teintes", "Les Gravures"] },
  { id: "fait:lumina", prompt: "Après combien de combats un Picto est-il maîtrisé (et devient-il une Lumina) ?", answer: "4", wrong: ["2", "6", "10"] },
  {
    id: "fait:studio",
    prompt: "Quel studio a développé Clair Obscur : Expedition 33 ?",
    answer: "Sandfall Interactive",
    wrong: ["Kepler Interactive", "Don't Nod", "Spiders"],
    explanation: "Kepler Interactive en est l'éditeur.",
  },
  { id: "fait:montpellier", prompt: "Dans quelle ville est installé le studio Sandfall Interactive ?", answer: "Montpellier", wrong: ["Paris", "Lyon", "Bordeaux"] },
  { id: "fait:sortie", prompt: "En quelle année Clair Obscur : Expedition 33 est-il sorti ?", answer: "2025", wrong: ["2023", "2024", "2026"] },
  { id: "fait:musique", prompt: "Qui a composé la musique du jeu ?", answer: "Lorien Testard", wrong: ["Olivier Derivière", "Yoko Shimomura", "Gareth Coker"] },
];

export const clairObscurQuiz: QuizConfig = {
  questions: [...weakness(), ...bossZone(), ...pictoZone(), ...mechanics(), ...FACTS].filter((q) => q.wrong.length >= 3),
};
