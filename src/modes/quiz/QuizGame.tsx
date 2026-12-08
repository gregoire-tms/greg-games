"use client";
/* eslint-disable @next/next/no-img-element -- images locales déjà à la bonne taille */

import { GameTabs, useIsClient } from "@/modes/shared/GameTabs";
import { ReportButton } from "@/modes/shared/ReportButton";
import { useSeries } from "@/modes/shared/series";
import { SeriesEnd } from "@/modes/shared/SeriesEnd";
import { buildShareText } from "@/modes/shared/share";
import { useCopy } from "@/modes/shared/useCopy";
import { quoted } from "@/modes/citation/reveal";
import { choicesOf, isRight, QUESTIONS, questionType, quizShareLines, quizVerdict } from "./rules";
import type { QuizConfig, QuizQuestion } from "./types";

interface Props {
  universeId: string;
  universeName: string;
  config: QuizConfig;
}

export function QuizGame(props: Props) {
  return useIsClient() ? <Game {...props} /> : <Skeleton />;
}

function Skeleton() {
  return (
    <div className="space-y-6" aria-busy>
      <div className="mx-auto h-11 w-72 animate-pulse rounded-full bg-card" />
      <div className="h-40 animate-pulse rounded-2xl bg-card" />
      <div className="grid gap-2 sm:grid-cols-2">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-14 animate-pulse rounded-xl bg-card" />
        ))}
      </div>
    </div>
  );
}

function Game({ universeId, universeName, config }: Props) {
  const series = useSeries<QuizQuestion, string>({
    salt: `${universeId}:quiz`,
    items: config.questions,
    count: QUESTIONS,
    score: (q, choice) => (isRight(q, choice) ? 1 : 0),
    group: questionType,
  });
  const { tab, setTab, dayKey, list, answers, points, total, revealing, finished, index, item: question } = series;
  const [copied, copy] = useCopy();

  function share() {
    return copy(
      buildShareText({
        universeName,
        modeName: "Quiz",
        dayKey,
        guessCount: list.length,
        result: `${total}/${list.length} bonnes réponses`,
        lines: quizShareLines(points.map((p) => p > 0)),
        url: window.location.href,
      }),
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-center">
        <GameTabs tab={tab} onChange={setTab} />
      </div>

      <p className="text-center text-muted">
        {tab === "daily"
          ? `${QUESTIONS} questions, les mêmes pour tout le monde aujourd'hui.`
          : `${QUESTIONS} questions au hasard parmi ${config.questions.length}, autant de parties que tu veux.`}
      </p>

      {finished ? (
        <section className="cell-reveal rounded-2xl border border-correct/50 bg-correct/10 p-5 text-center sm:p-6">
          <p className="text-sm text-muted">{quizVerdict(total, list.length)}</p>
          <p className="font-display text-4xl font-bold text-fg tabular-nums">
            {total} <span className="text-xl font-semibold text-muted">/ {list.length}</span>
          </p>
          <ol className="mx-auto mt-5 max-w-xl space-y-1.5 text-left text-sm">
            {list.map((q, i) => (
              <li key={q.id} className="flex gap-2 rounded-lg bg-page/60 px-3 py-2">
                <span aria-hidden>{points[i] ? "🟩" : "🟥"}</span>
                <span className="text-muted">
                  {q.quote ? `${q.prompt} ${quoted(q.quote)}` : q.prompt}{" "}
                  <span className="font-semibold text-fg">{q.answer}</span>
                  <span className="sr-only">{points[i] ? " : juste" : " : faux"}</span>
                </span>
              </li>
            ))}
          </ol>
          <SeriesEnd
            daily={tab === "daily"}
            stats={series.stats}
            dayKey={dayKey}
            formatBest={(best) => `${best}/${QUESTIONS}`}
            copied={copied}
            onShare={share}
            onFree={() => setTab("free")}
            onNewGame={series.newFreeGame}
          />
        </section>
      ) : (
        <>
          <div className="flex items-baseline justify-between px-1 text-sm text-muted">
            <span>
              Question <span className="font-semibold text-fg">{index + 1}</span> / {list.length}
            </span>
            <span>
              <span className="font-semibold text-fg tabular-nums">{total}</span> bonne{total > 1 ? "s" : ""} réponse{total > 1 ? "s" : ""}
            </span>
          </div>

          <Question key={question.id} question={question} />

          <div className="grid gap-2 sm:grid-cols-2">
            {choicesOf(question).map((choice) => {
              const chosen = revealing && answers[index] === choice;
              const right = isRight(question, choice);
              const style = !revealing
                ? "border-line bg-card text-fg hover:border-accent"
                : right
                  ? "border-correct bg-correct/20 text-fg"
                  : chosen
                    ? "border-wrong bg-wrong/20 text-fg"
                    : "border-line bg-card text-muted opacity-60";
              return (
                <button
                  key={choice}
                  type="button"
                  disabled={revealing}
                  onClick={() => series.answer(choice)}
                  className={`rounded-xl border px-4 py-3 text-left font-semibold transition disabled:cursor-default ${style}`}
                >
                  {choice}
                  {revealing && (right || chosen) && <span className="sr-only">{right ? " : bonne réponse" : " : ta réponse, fausse"}</span>}
                </button>
              );
            })}
          </div>

          {revealing && (
            <div className="cell-reveal flex flex-col items-center gap-3 text-center">
              <p className="text-fg">
                <span className="font-display text-lg font-semibold">{points[index] ? "Bonne réponse !" : "Raté…"}</span>{" "}
                {question.explanation && <span className="text-muted">{question.explanation}</span>}
              </p>
              <button onClick={series.next} className="rounded-xl bg-accent px-5 py-2.5 font-semibold text-page transition hover:brightness-110">
                {index + 1 < list.length ? "Question suivante" : "Voir mon score"}
              </button>
              <ReportButton context={`${universeName} · Quiz · question ${question.id}`} />
            </div>
          )}
        </>
      )}
    </div>
  );
}

function Question({ question }: { question: QuizQuestion }) {
  return (
    <div className="cell-reveal mx-auto flex w-full max-w-2xl flex-col items-center gap-4 rounded-2xl border border-line bg-card p-5 text-center sm:p-6">
      {question.image && (
        <div className="zoom-stage grid h-44 w-44 place-items-center rounded-2xl sm:h-56 sm:w-56">
          <img src={question.image} alt="Image de la question" className="max-h-[85%] max-w-[85%] object-contain" />
        </div>
      )}
      <p className="font-display text-xl font-semibold text-fg sm:text-2xl">{question.prompt}</p>
      {question.quote && <blockquote className="font-display text-lg leading-snug text-fg italic">{quoted(question.quote)}</blockquote>}
    </div>
  );
}
