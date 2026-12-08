"use client";

import { getDayKey } from "@/lib/daily";
import { useIsClient } from "@/modes/shared/GameTabs";
import { dailyDone } from "@/modes/shared/progress";

/** « Jouer », ou « ✓ Fait » quand le défi du jour de ce mode est terminé (lu dans le navigateur). */
export function PlayBadge({ universeId, modeId }: { universeId: string; modeId: string }) {
  const done = useIsClient() && dailyDone(universeId, modeId, getDayKey());
  return done ? (
    <span className="rounded-full border border-correct/60 bg-correct/15 px-3 py-1 text-xs font-semibold text-fg">
      ✓ Fait aujourd&apos;hui
    </span>
  ) : (
    <span className="rounded-full bg-accent px-3 py-1 text-xs font-semibold text-page">Jouer</span>
  );
}

/** « ✓ » devant le nom d'un mode dont le défi du jour est terminé (rien sinon). */
export function DoneMark({ universeId, modeId }: { universeId: string; modeId: string }) {
  const done = useIsClient() && dailyDone(universeId, modeId, getDayKey());
  return done ? (
    <>
      <span aria-hidden>✓ </span>
      <span className="sr-only">(fait aujourd&apos;hui) </span>
    </>
  ) : null;
}
