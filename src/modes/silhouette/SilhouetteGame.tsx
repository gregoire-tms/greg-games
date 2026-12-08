"use client";

/* eslint-disable @next/next/no-img-element -- image locale déjà à la bonne taille */
import { Avatar } from "@/components/Avatar";
import { DailyGame, type RoundView } from "@/modes/shared/DailyGame";
import { hintsUnlocked, missesForHint, PIXEL_STEPS, pixelsFor, silhouetteShareLines } from "./reveal";
import { SilhouetteCanvas } from "./SilhouetteCanvas";
import type { SilhouetteConfig, SilhouetteEntity } from "./types";

export function SilhouetteGame({
  universeId,
  universeName,
  config,
}: {
  universeId: string;
  universeName: string;
  config: SilhouetteConfig;
}) {
  return (
    <DailyGame
      universeId={universeId}
      universeName={universeName}
      mode={{ id: "silhouette", name: "Silhouette" }}
      entityLabel={config.entityLabel}
      entities={config.entities}
      renderTop={(round) => <Board round={round} entityLabel={config.entityLabel} />}
      renderBottom={(round) => <Guesses round={round} />}
      shareLines={({ guesses, won }) => silhouetteShareLines(guesses.length, won)}
    />
  );
}

function Board({ round, entityLabel }: { round: RoundView<SilhouetteEntity>; entityLabel: string }) {
  const { target, guesses, won, finished } = round;
  const misses = guesses.length - (won ? 1 : 0);
  const pixels = pixelsFor(misses);
  const hints = target.hints ?? [];
  const unlocked = hintsUnlocked(misses);
  const step = Math.min(misses, PIXEL_STEPS.length);

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="silhouette-stage relative aspect-square w-56 overflow-hidden rounded-3xl border border-line sm:w-80">
        {finished ? (
          <img src={target.full} alt={target.name} className="cell-reveal h-full w-full object-contain p-[8%]" />
        ) : (
          <div className="h-full w-full text-page">
            <SilhouetteCanvas
              src={target.silhouette}
              pixels={pixels}
              label={`Silhouette du ${entityLabel} à deviner${pixels ? ", pixelisée" : ""}`}
            />
          </div>
        )}
      </div>

      {!finished && (
        <p className="text-sm text-muted" aria-live="polite">
          {pixels
            ? `Netteté ${step + 1}/${PIXEL_STEPS.length + 1} : elle se précise à chaque essai raté.`
            : hints.length > 0
              ? "Silhouette nette. Chaque essai raté rapproche d'un indice."
              : "Silhouette nette."}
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
                <span className="font-semibold">
                  {open ? hint.value : `dans ${left} essai${left > 1 ? "s" : ""}`}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function Guesses({ round }: { round: RoundView<SilhouetteEntity> }) {
  if (round.guesses.length === 0) return null;
  return (
    <ul aria-label="Essais" className="flex flex-wrap justify-center gap-2">
      {[...round.guesses].reverse().map((g) => {
        const right = g.id === round.target.id;
        return (
          <li
            key={g.id}
            className={`cell-reveal flex items-center gap-2 rounded-full border py-1 pr-3.5 pl-1 text-sm font-semibold text-fg ${
              right ? "border-correct bg-correct/20" : "border-wrong/60 bg-wrong/15"
            }`}
          >
            <Avatar entity={g} size={28} />
            {g.name}
            <span className="sr-only">{right ? " : juste" : " : faux"}</span>
          </li>
        );
      })}
    </ul>
  );
}
