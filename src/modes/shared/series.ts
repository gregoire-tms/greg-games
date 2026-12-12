"use client";

import { useEffect, useMemo, useState } from "react";
import { getDayKey, hashString, pickDailySet, pickVaried } from "@/lib/daily";
import { randomSample } from "@/lib/random";
import { loadJSON, saveJSON } from "@/lib/storage";
import type { Tab } from "./GameTabs";
import { EMPTY_STATS, recordWin, type Stats } from "./stats";

/**
 * Les modes « en plusieurs manches » (Carte, Quiz) : une série de N éléments
 * (lieux, questions…), une réponse par élément, un résultat affiché après
 * chaque réponse, puis un score final. Défi du jour (le même pour tous) et
 * illimité, sauvegarde et statistiques.
 */

/** `wins` compte les défis du jour terminés ; `best`, le meilleur score. */
export interface SeriesStats extends Stats {
  best: number;
}

const EMPTY_SERIES_STATS: SeriesStats = { ...EMPTY_STATS, best: 0 };

interface SeriesState<A> {
  ids: string[];
  /** Une réponse par élément joué. */
  answers: A[];
  /** Nombre de résultats déjà vus (on passe à l'élément suivant en cliquant). */
  shown: number;
}

interface DailySeries<A> extends SeriesState<A> {
  dayKey: string;
}

export function useSeries<I extends { id: string }, A>({
  salt,
  items,
  count,
  score,
  group,
  initialTab = "daily",
}: {
  /** « univers:mode » : tirage du défi du jour et clés de sauvegarde. */
  salt: string;
  items: readonly I[];
  /** Éléments par partie. */
  count: number;
  /** Points d'une réponse. */
  score: (item: I, answer: A) => number;
  /** Si donné : des parties variées, avec peu d'éléments du même groupe (type de question…). */
  group?: (item: I) => string;
  /** Onglet affiché au départ (pour le garder quand on change de variante). */
  initialTab?: Tab;
}) {
  const dailyKey = `gg:${salt}:daily`;
  const statsKey = `gg:${salt}:stats`;
  const byId = useMemo(() => new Map(items.map((i) => [i.id, i])), [items]);

  const [tab, setTab] = useState<Tab>(initialTab);
  const [dayKey] = useState(() => getDayKey());
  const [daily, setDaily] = useState<DailySeries<A>>(() => {
    const saved = loadJSON<DailySeries<A> | null>(dailyKey, null);
    if (saved && saved.dayKey === dayKey && Array.isArray(saved.ids) && Array.isArray(saved.answers) && saved.ids.every((id) => byId.has(id))) {
      return saved;
    }
    const picked = group ? pickVaried(items, group, hashString(`${salt}:${dayKey}`), count) : pickDailySet(items, salt, dayKey, count);
    return { dayKey, ids: picked.map((i) => i.id), answers: [], shown: 0 };
  });
  const newFree = (): SeriesState<A> => {
    const picked = group ? pickVaried(items, group, Math.floor(Math.random() * 2 ** 32), count) : randomSample(items, count);
    return { ids: picked.map((i) => i.id), answers: [], shown: 0 };
  };
  const [free, setFree] = useState<SeriesState<A>>(newFree);
  const [stats, setStats] = useState<SeriesStats>(() => ({ ...EMPTY_SERIES_STATS, ...loadJSON(statsKey, EMPTY_SERIES_STATS) }));

  useEffect(() => saveJSON(dailyKey, daily), [dailyKey, daily]);
  useEffect(() => saveJSON(statsKey, stats), [statsKey, stats]);

  const game = tab === "daily" ? daily : free;
  const list = game.ids.map((id) => byId.get(id)!);
  const points = game.answers.map((a, i) => score(list[i], a));
  const total = points.reduce((a, b) => a + b, 0);
  const revealing = game.answers.length > game.shown;
  const finished = game.shown >= list.length;
  const index = revealing ? game.answers.length - 1 : Math.min(game.answers.length, list.length - 1);

  function answer(a: A) {
    if (revealing || finished) return;
    const add = <S extends SeriesState<A>>(g: S): S => ({ ...g, answers: [...g.answers, a] });
    if (tab === "daily") {
      setDaily(add);
      if (daily.answers.length + 1 === list.length) {
        const final = total + score(list[index], a);
        setStats((s) => ({ ...recordWin(s, dayKey), best: Math.max(s.best, final) }));
      }
    } else {
      setFree(add);
    }
  }

  function next() {
    const show = <S extends SeriesState<A>>(g: S): S => ({ ...g, shown: g.answers.length });
    if (tab === "daily") setDaily(show);
    else setFree(show);
  }

  return {
    tab,
    setTab,
    dayKey,
    /** Les éléments de la partie en cours. */
    list,
    answers: game.answers,
    /** Points de chaque réponse donnée. */
    points,
    total,
    /** On montre le résultat de la dernière réponse. */
    revealing,
    finished,
    /** L'élément affiché (en jeu ou en résultat). */
    index,
    item: list[index],
    answer,
    next,
    newFreeGame: () => setFree(newFree()),
    stats,
  };
}
