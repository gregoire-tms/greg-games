/** Règles du mode Quiz. Rien ici ne lit la date ni le hasard. */
import { hashString, seededShuffle } from "@/lib/daily";
import type { QuizQuestion } from "./types";

/** Questions par partie. */
export const QUESTIONS = 10;

/** Les choix dans l'ordre affiché : mélangés, mais toujours dans le même ordre pour une question. */
/** Le type d'une question, d'après son id « type:sujet ». */
export const questionType = (q: QuizQuestion) => q.id.split(":")[0];

export function choicesOf(q: QuizQuestion): string[] {
  const all = [q.answer, ...q.wrong];
  // Des nombres (élixir, année…) : dans l'ordre, c'est plus lisible et ça ne dévoile rien.
  if (all.every((c) => /^\d+$/.test(c))) return all.sort((a, b) => Number(a) - Number(b));
  return seededShuffle(all, hashString(`choix:${q.id}`));
}

export function isRight(q: QuizQuestion, choice: string): boolean {
  return choice === q.answer;
}

export function quizVerdict(score: number, total: number): string {
  if (score === total) return "Sans faute !";
  if (score >= total * 0.8) return "Excellent !";
  if (score >= total * 0.5) return "Pas mal !";
  return "Il faut réviser…";
}

/** Un carré par question : vert juste, rouge faux. */
export function quizShareLines(results: readonly boolean[]): string[] {
  return [results.map((r) => (r ? "🟩" : "🟥")).join("")];
}

/**
 * Pour fabriquer des questions : `count` mauvaises réponses tirées de `pool`
 * (sans la bonne ni les doublons), toujours les mêmes pour un même `seed`.
 */
export function pickWrong(pool: readonly string[], exclude: readonly string[], seed: string, count = 3): string[] {
  const banned = new Set(exclude);
  const candidates = [...new Set(pool)].filter((p) => !banned.has(p));
  return seededShuffle(candidates, hashString(seed)).slice(0, count);
}
