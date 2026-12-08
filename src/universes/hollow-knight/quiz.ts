import type { Entity } from "@/modes/classic/types";
import { pickWrong } from "@/modes/quiz/rules";
import type { QuizConfig, QuizQuestion } from "@/modes/quiz/types";
import { hollowKnightCitation } from "./citation";
import { hollowKnightClassic } from "./classique";
import { hollowKnightZoom } from "./zoom";

/*
 * Mode Quiz — Hollow Knight & Silksong.
 *
 * La plupart des questions sont fabriquées à partir des données des autres
 * modes (personnages, zones, rôles, répliques, images), donc corrigées en même
 * temps qu'elles (overrides.ts). Seuls les personnages « connus » (hors
 * hardcore) servent, pour rester jouable. Quelques questions de culture
 * générale sont écrites à la main plus bas.
 *
 * Les `id` des questions sont stables : « type:personnage ».
 */

const known = hollowKnightClassic.entities.filter((e) => !e.hardcoreOnly);
const list = (e: Entity, key: string) => {
  const v = e.attrs[key];
  return Array.isArray(v) ? v.map(String) : [String(v)];
};
const games = (e: Entity) => list(e, "jeux");
const sameGame = (e: Entity) => known.filter((o) => o.id !== e.id && games(o).some((g) => games(e).includes(g)));
const names = (pool: readonly Entity[]) => pool.map((o) => o.name);

const VARIOUS = "Plusieurs zones";
const DLCS = ["Hidden Dreams", "The Grimm Troupe", "Lifeblood", "Godmaster"];

function whoIsIt(): QuizQuestion[] {
  const pictures = new Map(hollowKnightZoom.entities.map((e) => [e.id, e.picture]));
  return known.flatMap((e) => {
    const image = pictures.get(e.id);
    if (!image) return [];
    const id = `image:${e.id}`;
    return [{ id, prompt: "Qui est-ce ?", image, answer: e.name, wrong: pickWrong(names(sameGame(e)), [e.name], id) }];
  });
}

function whoSaidIt(): QuizQuestion[] {
  const quotes = new Map(hollowKnightCitation.entities.map((e) => [e.id, e.quotes]));
  return known.flatMap((e) => {
    const quote = quotes.get(e.id)?.[0];
    if (!quote) return [];
    const id = `citation:${e.id}`;
    return [{ id, prompt: "Qui a dit ça ?", quote, answer: e.name, wrong: pickWrong(names(sameGame(e)), [e.name], id) }];
  });
}

function where(): QuizQuestion[] {
  // Le jeu de chaque zone, d'après les personnages d'un seul jeu (pour ne pas proposer une zone de
  // Silksong dans une question sur Hollow Knight : trop facile).
  const zoneGame = new Map<string, string>();
  for (const e of hollowKnightClassic.entities) {
    if (games(e).length !== 1) continue;
    for (const z of list(e, "zones")) if (z !== VARIOUS) zoneGame.set(z, games(e)[0]);
  }
  return known.flatMap((e) => {
    if (games(e).length !== 1) return [];
    const zones = list(e, "zones").filter((z) => z !== VARIOUS);
    if (zones.length === 0) return [];
    const others = [...zoneGame].filter(([, game]) => game === games(e)[0]).map(([z]) => z);
    const id = `zone:${e.id}`;
    const wrong = pickWrong(others, zones, id);
    if (wrong.length < 3) return [];
    return [
      {
        id,
        prompt: `Où peut-on rencontrer ${e.name} ?`,
        answer: zones[0],
        wrong,
        explanation: `${e.name} : ${zones.join(", ")}.`,
      },
    ];
  });
}

/** « Lequel de ces personnages est un marchand ? » (une question par personnage qui a le rôle). */
function withRole(role: string, slug: string, prompt: string): QuizQuestion[] {
  return known.flatMap((e) => {
    if (!list(e, "roles").includes(role)) return [];
    const id = `${slug}:${e.id}`;
    const others = sameGame(e).filter((o) => !list(o, "roles").includes(role));
    return [{ id, prompt, answer: e.name, wrong: pickWrong(names(others), [e.name], id), explanation: `${e.name} : ${list(e, "roles").join(", ")}.` }];
  });
}

function dlc(): QuizQuestion[] {
  return known.flatMap((e) => {
    const apparition = String(e.attrs.apparition);
    if (!DLCS.includes(apparition)) return [];
    const id = `dlc:${e.id}`;
    return [
      {
        id,
        prompt: `Quel contenu de Hollow Knight a ajouté ${e.name} ?`,
        answer: apparition,
        wrong: pickWrong([...DLCS, "Jeu de base"], [apparition], id),
      },
    ];
  });
}

/** Nom affiché d'un personnage (le même que dans les autres modes). */
function n(id: string): string {
  const e = hollowKnightClassic.entities.find((x) => x.id === id);
  if (!e) throw new Error(`Quiz : personnage inconnu « ${id} »`);
  return e.name;
}

/** Culture générale, écrite à la main (à relire si un ami signale une erreur). */
const FACTS: QuizQuestion[] = [
  { id: "fait:royaume-hk", prompt: "Comment s'appelle le royaume déchu de Hollow Knight ?", answer: "Hallownest", wrong: ["Pharloom", "Dirtmouth", "Godhome"] },
  { id: "fait:royaume-silksong", prompt: "Dans quel royaume se déroule Silksong ?", answer: "Pharloom", wrong: ["Hallownest", "Dirtmouth", "Le Bloc"] },
  { id: "fait:studio", prompt: "Quel studio a créé Hollow Knight ?", answer: "Team Cherry", wrong: ["Supercell", "Motion Twin", "Moon Studios"] },
  { id: "fait:pays", prompt: "De quel pays vient Team Cherry ?", answer: "Australie", wrong: ["Canada", "Nouvelle-Zélande", "Royaume-Uni"] },
  { id: "fait:sortie-hk", prompt: "En quelle année est sorti Hollow Knight ?", answer: "2017", wrong: ["2015", "2019", "2014"] },
  { id: "fait:sortie-silksong", prompt: "En quelle année est sorti Silksong ?", answer: "2025", wrong: ["2023", "2024", "2026"] },
  { id: "fait:monnaie", prompt: "Quelle est la monnaie d'Hallownest ?", answer: "Les Geo", wrong: ["Les Rosaires", "L'Essence", "L'Âme"] },
  { id: "fait:reveurs", prompt: "Combien de Rêveurs gardent le sceau du Temple de l'Œuf Noir ?", answer: "3", wrong: ["2", "4", "5"] },
  { id: "fait:mere-hornet", prompt: "Qui est la mère de Hornet ?", answer: n("herrah-the-beast"), wrong: [n("white-lady"), n("monomon-the-teacher"), n("hive-queen-vespa")] },
  { id: "fait:infection", prompt: "D'où vient l'Infection qui ravage Hallownest ?", answer: "De la Radiance", wrong: ["Du Roi Pâle", "Du Vide", "De la Troupe de Grimm"] },
  { id: "fait:village", prompt: "Comment s'appelle le village au-dessus d'Hallownest, où commence l'aventure ?", answer: "Dirtmouth", wrong: ["Clochelle", "Le Bloc", "Coquibois"] },
  { id: "fait:protagoniste-silksong", prompt: "Qui est l'héroïne de Silksong ?", answer: n("hornet"), wrong: [n("myla"), n("monomon-the-teacher"), n("white-lady")] },
  { id: "fait:arme", prompt: "Comment s'appelle l'arme du Chevalier dans la version française ?", answer: "L'Aiguillon", wrong: ["L'Aiguille", "Le Dard", "La Lame"] },
  { id: "fait:cartes", prompt: "Qui vend les cartes des zones d'Hallownest pendant l'exploration ?", answer: n("cornifer"), wrong: [n("sly"), n("charm-lover-salubra"), n("elderbug")] },
  { id: "fait:encoches", prompt: "Qui vend des encoches de charme ?", answer: n("charm-lover-salubra"), wrong: [n("sly"), n("iselda"), n("leg-eater")] },
];

export const hollowKnightQuiz: QuizConfig = {
  questions: [
    ...whoIsIt(),
    ...whoSaidIt(),
    ...where(),
    ...withRole("Marchand", "marchand", "Lequel de ces personnages est un marchand ?"),
    ...withRole("Maître du clou", "maitre", "Lequel de ces personnages est un maître du clou ?"),
    ...dlc(),
    ...FACTS,
  ].filter((q) => q.wrong.length >= 3),
};
