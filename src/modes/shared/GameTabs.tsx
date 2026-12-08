"use client";

import { useSyncExternalStore } from "react";

export type Tab = "daily" | "free";

const noopSubscribe = () => () => {};

/**
 * Vrai une fois dans le navigateur. Les jeux dépendent de la date et de la
 * sauvegarde locale : le serveur n'en rend qu'un squelette.
 */
export function useIsClient(): boolean {
  return useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
}

/** Les onglets « Défi du jour » / « Illimité ». */
export function GameTabs({ tab, onChange }: { tab: Tab; onChange: (tab: Tab) => void }) {
  return (
    <div role="tablist" aria-label="Type de partie" className="flex rounded-full border border-line bg-card p-1">
      {(
        [
          ["daily", "Défi du jour"],
          ["free", "Illimité"],
        ] as const
      ).map(([id, text]) => (
        <button
          key={id}
          role="tab"
          aria-selected={tab === id}
          onClick={() => onChange(id)}
          className={`rounded-full px-5 py-2 text-sm font-semibold transition ${
            tab === id ? "bg-accent text-page" : "text-muted hover:text-fg"
          }`}
        >
          {text}
        </button>
      ))}
    </div>
  );
}
