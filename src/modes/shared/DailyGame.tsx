"use client";

import { type ReactNode, useEffect, useMemo, useState } from "react";
import { Avatar } from "@/components/Avatar";
import { Countdown } from "@/components/Countdown";
import { getDayKey, pickDaily, shiftDayKey } from "@/lib/daily";
import { randomItem } from "@/lib/random";
import { loadJSON, saveJSON } from "@/lib/storage";
import { GameTabs, type Tab, useIsClient } from "./GameTabs";
import { GuessInput } from "./GuessInput";
import { capitalize, noun } from "./noun";
import { ReportButton } from "./ReportButton";
import { entityPool } from "./search";
import { buildShareText } from "./share";
import { currentStreak, EMPTY_STATS, recordWin, type Stats } from "./stats";
import type { GuessEntity } from "./types";

/** Ce que voit un mode de la partie en cours, pour dessiner son plateau. */
export interface RoundView<E extends GuessEntity> {
  target: E;
  /** Dans l'ordre où ils ont été joués. */
  guesses: readonly E[];
  won: boolean;
  /** Gagnée, perdue ou abandonnée. */
  finished: boolean;
  /** Défi du jour (sinon : partie illimitée). */
  daily: boolean;
  /** Illimité avec limite (`freeMissLimit`) : essais ratés encore permis. Sinon null. */
  missesLeft: number | null;
  /** Propre à la partie (la date pour le défi du jour) : pour varier ce qu'on montre d'une partie à l'autre. */
  seed: string;
}

export interface DailyGameProps<E extends GuessEntity> {
  universeId: string;
  universeName: string;
  /** Sert aux clés de sauvegarde (`gg:<univers>:<mode>:…`) et au texte de partage. */
  mode: { id: string; name: string };
  /** Ce qu'on devine, au singulier : « personnage », « carte »… */
  entityLabel: string;
  /** Pour accorder les phrases : « une carte », « la carte du jour ». */
  entityFeminine?: boolean;
  entities: readonly E[];
  /** Affiché au-dessus de la saisie (ex. le gros plan du mode Zoom). */
  renderTop?: (round: RoundView<E>) => ReactNode;
  /** Affiché sous la saisie (ex. le tableau des essais). */
  renderBottom?: (round: RoundView<E>) => ReactNode;
  /** Les lignes d'emojis du partage, sans dévoiler la réponse. */
  shareLines: (round: RoundView<E>) => string[];
  /** En illimité, la partie est perdue (et la réponse donnée) au bout de ce nombre d'essais ratés. */
  freeMissLimit?: number;
}

interface GameState {
  targetId: string;
  /** Illimité : tirée au hasard à chaque partie. Défi du jour : la date. */
  seed?: string;
  guesses: string[];
  won: boolean;
  gaveUp?: boolean;
}

interface DailySave extends GameState {
  dayKey: string;
}

interface Prefs {
  hardcore: boolean;
}

/**
 * La coquille commune à tous les modes : onglets « Défi du jour » / « Illimité »,
 * interrupteur hardcore, sauvegarde, statistiques, partage.
 *
 * Le jeu dépend de la date et de la sauvegarde du navigateur : on ne l'affiche
 * qu'une fois côté client (le serveur rend un squelette).
 */
export function DailyGame<E extends GuessEntity>(props: DailyGameProps<E>) {
  return useIsClient() ? <Game {...props} /> : <GameSkeleton />;
}

function GameSkeleton() {
  return (
    <div className="space-y-6" aria-busy>
      <div className="flex flex-col items-center gap-3">
        <div className="h-11 w-72 animate-pulse rounded-full bg-card" />
        <div className="h-9 w-48 animate-pulse rounded-full bg-card" />
      </div>
      <div className="h-12 animate-pulse rounded-xl bg-card" />
    </div>
  );
}

function newFreeGame(entities: readonly GuessEntity[]): GameState {
  return { targetId: randomItem(entities).id, guesses: [], won: false, seed: String(Math.random()) };
}

/** Chaque mode (normal / hardcore) a son propre défi du jour, sa sauvegarde et ses statistiques. */
function Game<E extends GuessEntity>(props: DailyGameProps<E>) {
  const { universeId, mode, entities } = props;
  // Le choix hardcore vaut pour tous les modes d'un univers.
  const prefsKey = `gg:${universeId}:prefs`;
  const hasHardcore = useMemo(() => entities.some((e) => e.hardcoreOnly), [entities]);
  const [tab, setTab] = useState<Tab>("daily");
  const [hardcore, setHardcore] = useState(
    () => hasHardcore && loadJSON<Prefs>(prefsKey, { hardcore: false }).hardcore === true,
  );
  useEffect(() => saveJSON(prefsKey, { hardcore }), [prefsKey, hardcore]);

  const pool = useMemo(() => entityPool(entities, hardcore), [entities, hardcore]);
  const salt = `${universeId}:${mode.id}${hardcore ? ":hardcore" : ""}`;

  return (
    <div className="space-y-6">
      <div className="flex flex-col items-center gap-3">
        <GameTabs tab={tab} onChange={setTab} />
        {hasHardcore && <HardcoreSwitch checked={hardcore} onChange={setHardcore} />}
      </div>

      <Round key={salt} {...props} salt={salt} pool={pool} hardcore={hardcore} tab={tab} setTab={setTab} />
    </div>
  );
}

function HardcoreSwitch({ checked, onChange }: { checked: boolean; onChange: (value: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`flex items-center gap-2.5 rounded-full border px-3.5 py-1.5 text-sm font-semibold transition ${
        checked ? "border-wrong/70 bg-wrong/15 text-fg" : "border-line bg-card text-muted hover:text-fg"
      }`}
    >
      <span aria-hidden className={`relative h-5 w-9 shrink-0 rounded-full transition-colors ${checked ? "bg-wrong" : "bg-line"}`}>
        <span
          className={`absolute top-0.5 left-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform ${
            checked ? "translate-x-4" : ""
          }`}
        />
      </span>
      Mode hardcore
      <span aria-hidden>{checked ? "💀" : ""}</span>
    </button>
  );
}

/** Une partie (défi du jour ou illimitée) dans un mode donné. */
function Round<E extends GuessEntity>({
  universeName,
  mode,
  entityLabel,
  entityFeminine,
  renderTop,
  renderBottom,
  shareLines,
  freeMissLimit,
  salt,
  pool,
  hardcore,
  tab,
  setTab,
}: DailyGameProps<E> & {
  /** Sert au tirage du défi du jour et aux clés de sauvegarde. */
  salt: string;
  /** Les entités jouables dans ce mode. */
  pool: readonly E[];
  hardcore: boolean;
  tab: Tab;
  setTab: (tab: Tab) => void;
}) {
  const label = noun(entityLabel, entityFeminine);
  const dailyStorageKey = `gg:${salt}:daily`;
  const statsStorageKey = `gg:${salt}:stats`;

  const byId = useMemo(() => new Map(pool.map((e) => [e.id, e])), [pool]);
  const [dayKey] = useState(() => getDayKey());
  const yesterday = useMemo(() => pickDaily(pool, salt, shiftDayKey(dayKey, -1)), [pool, salt, dayKey]);

  const [daily, setDaily] = useState<DailySave>(() => {
    const saved = loadJSON<DailySave | null>(dailyStorageKey, null);
    if (saved && saved.dayKey === dayKey && byId.has(saved.targetId)) {
      return { ...saved, guesses: saved.guesses.filter((id) => byId.has(id)) };
    }
    return { dayKey, targetId: pickDaily(pool, salt, dayKey).id, guesses: [], won: false };
  });
  const [free, setFree] = useState<GameState>(() => newFreeGame(pool));
  const [stats, setStats] = useState<Stats>(() => loadJSON(statsStorageKey, EMPTY_STATS));
  const [copied, setCopied] = useState<"ok" | "error" | null>(null);

  useEffect(() => saveJSON(dailyStorageKey, daily), [dailyStorageKey, daily]);
  useEffect(() => saveJSON(statsStorageKey, stats), [statsStorageKey, stats]);

  const game = tab === "daily" ? daily : free;
  const target = byId.get(game.targetId) as E;
  const guesses = game.guesses.map((id) => byId.get(id) as E);
  const guessedIds = useMemo(() => new Set(game.guesses), [game.guesses]);
  const finished = game.won || Boolean(game.gaveUp);
  const misses = guesses.length - (game.won ? 1 : 0);
  const missesLeft = tab === "free" && freeMissLimit !== undefined ? Math.max(0, freeMissLimit - misses) : null;
  const seed = tab === "daily" ? dayKey : (free.seed ?? "");
  const round: RoundView<E> = { target, guesses, won: game.won, finished, daily: tab === "daily", missesLeft, seed };

  function guess(entity: E) {
    if (finished) return;
    const won = entity.id === game.targetId;
    if (tab === "daily") {
      setDaily((d) => ({ ...d, guesses: [...d.guesses, entity.id], won }));
      if (won) setStats((s) => recordWin(s, dayKey));
    } else {
      setFree((f) => {
        const guesses = [...f.guesses, entity.id];
        const lost = !won && freeMissLimit !== undefined && guesses.length >= freeMissLimit;
        return { ...f, guesses, won, gaveUp: f.gaveUp || lost };
      });
    }
  }

  async function share() {
    const text = buildShareText({
      universeName,
      modeName: mode.name,
      dayKey,
      guessCount: guesses.length,
      lines: shareLines(round),
      url: window.location.href,
      hardcore,
    });
    try {
      await navigator.clipboard.writeText(text);
      setCopied("ok");
    } catch {
      setCopied("error");
    }
    setTimeout(() => setCopied(null), 2500);
  }

  const count = pool.length;
  const among = hardcore ? `parmi les ${count}, même les plus obscurs` : `parmi ${count}`;

  return (
    <>
      <p className="text-center text-muted">
        {tab === "daily"
          ? `Devine ${label.the} du jour ${among}. Même réponse pour tout le monde, nouvelle chaque nuit à minuit.`
          : `${capitalize(label.a)} au hasard ${among}, autant de parties que tu veux.`}
      </p>

      {renderTop?.(round)}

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
              onClick={() => setFree(newFreeGame(pool))}
              className="mt-5 rounded-xl bg-accent px-5 py-2.5 font-semibold text-page transition hover:brightness-110"
            >
              Nouvelle partie
            </button>
          )}
        </section>
      ) : (
        <div className="space-y-2">
          <GuessInput entities={pool} excludeIds={guessedIds} noun={label} onSelect={guess} />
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

      {renderBottom?.(round)}

      <ReportButton
        context={[universeName, mode.name, hardcore ? "hardcore" : "", finished ? `réponse : ${target.name} (${target.id})` : ""]
          .filter(Boolean)
          .join(" · ")}
      />

      {tab === "daily" && (
        <p className="text-center text-sm text-muted">
          Réponse d&apos;hier : <span className="font-semibold text-fg">{yesterday.name}</span>
        </p>
      )}
    </>
  );
}
