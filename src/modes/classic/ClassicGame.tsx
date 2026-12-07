"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { Avatar } from "@/components/Avatar";
import { Countdown } from "@/components/Countdown";
import { getDayKey, pickDaily, shiftDayKey } from "@/lib/daily";
import { randomItem } from "@/lib/random";
import { loadJSON, saveJSON } from "@/lib/storage";
import { compareEntities } from "./compare";
import { GuessInput } from "./GuessInput";
import { GuessTable, Legend } from "./GuessTable";
import { buildShareText } from "./share";
import { currentStreak, EMPTY_STATS, recordWin, type Stats } from "./stats";
import type { ClassicConfig, Entity } from "./types";

interface Props {
  universeId: string;
  universeName: string;
  config: ClassicConfig;
}

type Tab = "daily" | "free";

interface GameState {
  targetId: string;
  guesses: string[];
  won: boolean;
  gaveUp?: boolean;
}

interface DailySave extends GameState {
  dayKey: string;
}

const noopSubscribe = () => () => {};

/**
 * Le jeu dépend de la date et de la sauvegarde du navigateur : on ne l'affiche
 * qu'une fois côté client (le serveur rend un squelette).
 */
export function ClassicGame(props: Props) {
  const isClient = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
  return isClient ? <Game {...props} /> : <GameSkeleton />;
}

function GameSkeleton() {
  return (
    <div className="space-y-6" aria-busy>
      <div className="mx-auto h-11 w-72 animate-pulse rounded-full bg-card" />
      <div className="h-12 animate-pulse rounded-xl bg-card" />
    </div>
  );
}

function newFreeGame(entities: readonly Entity[]): GameState {
  return { targetId: randomItem(entities).id, guesses: [], won: false };
}

function Game({ universeId, universeName, config }: Props) {
  const salt = `${universeId}:classique`;
  const dailyStorageKey = `gg:${salt}:daily`;
  const statsStorageKey = `gg:${salt}:stats`;

  const byId = useMemo(() => new Map(config.entities.map((e) => [e.id, e])), [config]);
  const [dayKey] = useState(() => getDayKey());
  const yesterday = useMemo(
    () => pickDaily(config.entities, salt, shiftDayKey(dayKey, -1)),
    [config, salt, dayKey],
  );

  const [tab, setTab] = useState<Tab>("daily");
  const [daily, setDaily] = useState<DailySave>(() => {
    const saved = loadJSON<DailySave | null>(dailyStorageKey, null);
    if (saved && saved.dayKey === dayKey && byId.has(saved.targetId)) {
      return { ...saved, guesses: saved.guesses.filter((id) => byId.has(id)) };
    }
    return { dayKey, targetId: pickDaily(config.entities, salt, dayKey).id, guesses: [], won: false };
  });
  const [free, setFree] = useState<GameState>(() => newFreeGame(config.entities));
  const [stats, setStats] = useState<Stats>(() => loadJSON(statsStorageKey, EMPTY_STATS));
  const [copied, setCopied] = useState<"ok" | "error" | null>(null);

  useEffect(() => saveJSON(dailyStorageKey, daily), [dailyStorageKey, daily]);
  useEffect(() => saveJSON(statsStorageKey, stats), [statsStorageKey, stats]);

  const game = tab === "daily" ? daily : free;
  const target = byId.get(game.targetId) as Entity;
  const guesses = game.guesses.map((id) => byId.get(id) as Entity);
  const guessedIds = useMemo(() => new Set(game.guesses), [game.guesses]);
  const finished = game.won || Boolean(game.gaveUp);

  function guess(entity: Entity) {
    if (finished) return;
    const won = entity.id === game.targetId;
    if (tab === "daily") {
      setDaily((d) => ({ ...d, guesses: [...d.guesses, entity.id], won }));
      if (won) setStats((s) => recordWin(s, dayKey));
    } else {
      setFree((f) => ({ ...f, guesses: [...f.guesses, entity.id], won }));
    }
  }

  async function share() {
    const text = buildShareText({
      universeName,
      dayKey,
      rows: daily.guesses.map((id) => compareEntities(config, byId.get(id) as Entity, target)),
      url: window.location.href,
    });
    try {
      await navigator.clipboard.writeText(text);
      setCopied("ok");
    } catch {
      setCopied("error");
    }
    setTimeout(() => setCopied(null), 2500);
  }

  const count = config.entities.length;
  const label = config.entityLabel;

  return (
    <div className="space-y-6">
      <div role="tablist" aria-label="Type de partie" className="mx-auto flex w-fit rounded-full border border-line bg-card p-1">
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
            onClick={() => setTab(id)}
            className={`rounded-full px-5 py-2 text-sm font-semibold transition ${
              tab === id ? "bg-accent text-page" : "text-muted hover:text-fg"
            }`}
          >
            {text}
          </button>
        ))}
      </div>

      <p className="text-center text-muted">
        {tab === "daily"
          ? `Devine le ${label} du jour parmi ${count}. Même réponse pour tout le monde, nouvelle chaque nuit à minuit.`
          : `Un ${label} au hasard parmi ${count}, autant de parties que tu veux.`}
      </p>

      {finished ? (
        <section className="cell-reveal rounded-2xl border border-correct/50 bg-correct/10 p-5 text-center sm:p-6">
          <div className="mx-auto mb-3 w-fit">
            <Avatar entity={target} size={56} />
          </div>
          <p className="font-display text-2xl font-semibold text-fg">
            {game.won ? "Bravo !" : "Dommage…"} C&apos;était {target.name}.
          </p>
          {game.won && (
            <p className="mt-1 text-muted">
              Trouvé en {guesses.length} essai{guesses.length > 1 ? "s" : ""}.
            </p>
          )}

          {tab === "daily" ? (
            <>
              <dl className="mx-auto mt-5 grid max-w-sm grid-cols-3 gap-2">
                {(
                  [
                    ["Série", currentStreak(stats, dayKey)],
                    ["Record", stats.maxStreak],
                    ["Victoires", stats.wins],
                  ] as const
                ).map(([k, v]) => (
                  <div key={k} className="flex flex-col-reverse rounded-xl bg-page/60 p-3">
                    <dt className="text-xs text-muted">{k}</dt>
                    <dd className="font-display text-2xl font-semibold text-fg tabular-nums">{v}</dd>
                  </div>
                ))}
              </dl>
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                <button
                  onClick={share}
                  className="rounded-xl bg-accent px-5 py-2.5 font-semibold text-page transition hover:brightness-110"
                >
                  {copied === "ok" ? "Copié !" : copied === "error" ? "Copie impossible" : "Partager mon résultat"}
                </button>
                <button
                  onClick={() => setTab("free")}
                  className="rounded-xl border border-line bg-card px-5 py-2.5 font-semibold text-fg transition hover:border-accent"
                >
                  Jouer en illimité
                </button>
              </div>
              <p className="mt-4 text-sm text-muted">
                <Countdown />
              </p>
            </>
          ) : (
            <button
              onClick={() => setFree(newFreeGame(config.entities))}
              className="mt-5 rounded-xl bg-accent px-5 py-2.5 font-semibold text-page transition hover:brightness-110"
            >
              Nouvelle partie
            </button>
          )}
        </section>
      ) : (
        <div className="space-y-2">
          <GuessInput entities={config.entities} excludeIds={guessedIds} entityLabel={label} onSelect={guess} />
          <div className="flex justify-between px-1 text-sm text-muted">
            <span>
              {guesses.length} essai{guesses.length > 1 ? "s" : ""}
            </span>
            {tab === "free" && guesses.length > 0 && (
              <button onClick={() => setFree((f) => ({ ...f, gaveUp: true }))} className="underline-offset-4 hover:text-fg hover:underline">
                Abandonner
              </button>
            )}
          </div>
        </div>
      )}

      <GuessTable config={config} guesses={guesses} target={target} />
      <Legend />

      {tab === "daily" && (
        <p className="text-center text-sm text-muted">
          Réponse d&apos;hier : <span className="font-semibold text-fg">{yesterday.name}</span>
        </p>
      )}
    </div>
  );
}
