/** Règles du mode Quiz. Rien ici ne lit la date ni le hasard. */
import { hashString, seededShuffle } from "@/lib/daily";
import type { QuizQuestion } from "./types";

/** Questions par partie. */
export const QUESTIONS = 10;

/** Les choix dans l'ordre affiché : mélangés, mais toujours dans le même ordre pour une question. */
export function choicesOf(q: QuizQuestion): string[] {
  return seededShuffle([q.answer, ...q.wrong], hashString(`choix:${q.id}`));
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
