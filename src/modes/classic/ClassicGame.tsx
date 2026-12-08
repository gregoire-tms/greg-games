"use client";

import { DailyGame } from "@/modes/shared/DailyGame";
import { compareEntities } from "./compare";
import { AttributeHelp, GuessTable, Legend } from "./GuessTable";
import { classicShareLines } from "./share";
import type { ClassicConfig } from "./types";

export function ClassicGame({
  universeId,
  universeName,
  config,
}: {
  universeId: string;
  universeName: string;
  config: ClassicConfig;
}) {
  return (
    <DailyGame
      universeId={universeId}
      universeName={universeName}
      mode={{ id: "classique", name: "Classique" }}
      entityLabel={config.entityLabel}
      entityFeminine={config.entityFeminine}
      entities={config.entities}
      renderBottom={({ target, guesses }) => (
        <>
          <GuessTable config={config} guesses={guesses} target={target} />
          <Legend />
          <AttributeHelp attributes={config.attributes} />
        </>
      )}
      shareLines={({ target, guesses }) => classicShareLines(guesses.map((g) => compareEntities(config, g, target)))}
    />
  );
}
