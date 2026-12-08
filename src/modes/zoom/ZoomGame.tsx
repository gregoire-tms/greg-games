"use client";

import { DailyGame, type RoundView } from "@/modes/shared/DailyGame";
import { GuessChips } from "@/modes/shared/GuessChips";
import { noun, type Noun } from "@/modes/shared/noun";
import { squareShareLines } from "@/modes/shared/share";
import { FREE_MISSES, FULL_VIEW, hintsUnlocked, missesForHint, STEPS, viewFor } from "./reveal";
import { ZoomCanvas } from "./ZoomCanvas";
import type { ZoomConfig, ZoomEntity } from "./types";

export function ZoomGame({
  universeId,
  universeName,
  config,
}: {
  universeId: string;
  universeName: string;
  config: ZoomConfig;
}) {
  return (
    <DailyGame
      universeId={universeId}
      universeName={universeName}
      mode={{ id: "zoom", name: "Zoom" }}
      entityLabel={config.entityLabel}
      entityFeminine={config.entityFeminine}
      entities={config.entities}
      renderTop={(round) => <Board round={round} label={noun(config.entityLabel, config.entityFeminine)} />}
      renderBottom={(round) => <GuessChips round={round} />}
      shareLines={({ guesses, won }) => squareShareLines(guesses.length, won)}
      freeMissLimit={FREE_MISSES}
    />
  );
}

function Board({ round, label }: { round: RoundView<ZoomEntity>; label: Noun }) {
  const { target, guesses, won, finished, daily, missesLeft } = round;
  const misses = guesses.length - (won ? 1 : 0);
  const view = finished ? FULL_VIEW : viewFor(misses);
  // En illimité, pas d'indices pendant la partie : la réponse tombe après le dernier essai.
  const hints = daily || finished ? (target.hints ?? []) : [];
  const unlocked = hintsUnlocked(misses);
  const step = Math.min(misses, STEPS.length);

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="zoom-stage relative aspect-square w-56 overflow-hidden rounded-3xl border border-line sm:w-80">
        <ZoomCanvas
          src={target.picture}
          focus={target.focus}
          view={view}
          label={finished ? target.name : `Gros plan sur ${label.the} à deviner`}
        />
      </div>

      {!finished && (
        <p className="text-center text-sm text-muted" aria-live="polite">
          {step < STEPS.length
            ? `Zoom ${step + 1}/${STEPS.length + 1} : l'image dézoome à chaque essai raté.`
            : missesLeft === 1
              ? "Image entière : dernier essai !"
              : hints.length > 0
                ? "Image entière. Chaque essai raté rapproche d'un indice."
                : "Image entière."}
          {step < STEPS.length && missesLeft !== null && ` Encore ${missesLeft} essais.`}
        </p>
      )}

      {hints.length > 0 && (
        <ul className="grid w-full max-w-xl grid-cols-3 gap-2">
          {hints.map((hint, i) => {
            const open = finished || i < unlocked;
            const left = missesForHint(i) - misses;
            return (
              <li
                key={hint.label}
                className={`rounded-xl border px-2 py-2 text-center text-xs sm:px-3 sm:text-sm ${
                  open ? "cell-reveal border-accent/40 bg-accent/10 text-fg" : "border-line bg-card text-muted"
                }`}
              >
                <span className="block text-xs text-muted">{hint.label}</span>
                <span className="font-semibold">{open ? hint.value : `dans ${left} essai${left > 1 ? "s" : ""}`}</span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
