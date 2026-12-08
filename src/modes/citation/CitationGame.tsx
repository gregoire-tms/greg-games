"use client";

import { DailyGame, type RoundView } from "@/modes/shared/DailyGame";
import { GuessChips } from "@/modes/shared/GuessChips";
import { squareShareLines } from "@/modes/shared/share";
import { hintsUnlocked, missesForHint, missesForQuote, pickQuotes, quoted, quotesShown } from "./reveal";
import type { CitationConfig, CitationEntity } from "./types";

export function CitationGame({
  universeId,
  universeName,
  config,
  mode = { id: "citation", name: "Citation" },
}: {
  universeId: string;
  universeName: string;
  config: CitationConfig;
  /** Le même moteur sert au mode Description. */
  mode?: { id: string; name: string };
}) {
  return (
    <DailyGame
      universeId={universeId}
      universeName={universeName}
      mode={mode}
      entityLabel={config.entityLabel}
      entityFeminine={config.entityFeminine}
      entities={config.entities}
      renderTop={(round) => <Quotes round={round} quoteLabel={config.quoteLabel ?? "réplique"} />}
      renderBottom={(round) => <GuessChips round={round} />}
      shareLines={({ guesses, won }) => squareShareLines(guesses.length, won)}
    />
  );
}

const plural = (n: number) => `${n} essai${n > 1 ? "s" : ""}`;

function Quotes({ round, quoteLabel }: { round: RoundView<CitationEntity>; quoteLabel: string }) {
  const { target, guesses, won, finished, seed } = round;
  const misses = guesses.length - (won ? 1 : 0);
  const quotes = pickQuotes(target.quotes, seed, target.id);
  const shown = finished ? quotes.length : quotesShown(misses, quotes.length);
  const hints = target.hints ?? [];
  const unlocked = hintsUnlocked(misses, quotes.length);

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-3">
      {quotes.map((quote, i) =>
        i < shown ? (
          <blockquote
            key={quote}
            className="cell-reveal rounded-2xl border border-line bg-card px-5 py-4 text-center font-display text-lg leading-snug text-fg italic sm:px-7 sm:text-xl"
          >
            {quoted(quote)}
          </blockquote>
        ) : (
          <p key={quote} className="rounded-2xl border border-dashed border-line px-5 py-3 text-center text-sm text-muted">
            Une autre {quoteLabel} dans {plural(missesForQuote(i) - misses)}
          </p>
        ),
      )}

      {hints.length > 0 && (
        <ul className="grid grid-cols-2 gap-2">
          {hints.map((hint, i) => {
            const open = finished || i < unlocked;
            return (
              <li
                key={hint.label}
                className={`rounded-xl border px-3 py-2 text-center text-xs sm:text-sm ${
                  open ? "cell-reveal border-accent/40 bg-accent/10 text-fg" : "border-line bg-card text-muted"
                }`}
              >
                <span className="block text-xs text-muted">{hint.label}</span>
                <span className="font-semibold">{open ? hint.value : `dans ${plural(missesForHint(i, quotes.length) - misses)}`}</span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
