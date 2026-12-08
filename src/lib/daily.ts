/**
 * Défi du jour sans serveur : la réponse est calculée à partir de la date
 * (heure de Paris), donc tout le monde a la même chaque jour.
 *
 * Pour éviter les répétitions, les jours sont groupés en « cycles » de la
 * taille du jeu de données : chaque cycle est un mélange de toutes les entrées,
 * donc aucune réponse ne revient avant que toutes soient passées.
 */

export const TIME_ZONE = "Europe/Paris";

/** « 2026-12-08 » pour la date donnée, à l'heure de Paris. */
export function getDayKey(date: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

/** Nombre de jours depuis le 1er janvier 1970 pour une clé « AAAA-MM-JJ ». */
export function dayNumber(dayKey: string): number {
  const [y, m, d] = dayKey.split("-").map(Number);
  return Math.round(Date.UTC(y, m - 1, d) / 86_400_000);
}

export function shiftDayKey(dayKey: string, days: number): string {
  const [y, m, d] = dayKey.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

/** Hash FNV-1a 32 bits. */
export function hashString(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** Générateur pseudo-aléatoire déterministe (mulberry32). */
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

export function seededShuffle<T>(items: readonly T[], seed: number): T[] {
  const out = [...items];
  const rand = seededRandom(seed);
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** L'entrée du jour pour un jeu donné (`salt` = « univers:mode »). */
export function pickDaily<T>(items: readonly T[], salt: string, dayKey: string): T {
  const n = items.length;
  const day = dayNumber(dayKey);
  const cycle = Math.floor(day / n);
  const position = ((day % n) + n) % n;
  const order = seededShuffle(
    items.map((_, i) => i),
    hashString(`${salt}:${cycle}`),
  );
  return items[order[position]];
}

/**
 * Les `count` entrées du jour (modes à plusieurs manches : Carte, Quiz). Même
 * principe de cycles : aucune entrée ne revient avant que toutes soient passées.
 */
export function pickDailySet<T>(items: readonly T[], salt: string, dayKey: string, count: number): T[] {
  const perCycle = Math.max(1, Math.floor(items.length / count));
  const day = dayNumber(dayKey);
  const cycle = Math.floor(day / perCycle);
  const position = ((day % perCycle) + perCycle) % perCycle;
  const order = seededShuffle(
    items.map((_, i) => i),
    hashString(`${salt}:${cycle}`),
  );
  return order.slice(position * count, position * count + count).map((i) => items[i]);
}

/**
 * Tire `count` éléments variés, dans un ordre mélangé selon `seed` : au plus
 * `cap` par groupe (type de question…), pour qu'un groupe très nombreux ne
 * prenne pas toute la partie. S'il n'y a pas assez de groupes, la limite monte
 * d'un cran jusqu'à en avoir assez.
 */
export function pickVaried<T>(
  items: readonly T[],
  groupOf: (item: T) => string,
  seed: number,
  count: number,
  cap = Math.max(1, Math.floor(count / 5)),
): T[] {
  const order = seededShuffle(items, seed);
  const wanted = Math.min(count, items.length);
  const taken = new Set<T>();
  const perGroup = new Map<string, number>();
  for (let limit = cap; taken.size < wanted; limit++) {
    for (const item of order) {
      if (taken.size === wanted) break;
      const n = perGroup.get(groupOf(item)) ?? 0;
      if (taken.has(item) || n >= limit) continue;
      taken.add(item);
      perGroup.set(groupOf(item), n + 1);
    }
  }
  return order.filter((item) => taken.has(item));
}

/** Millisecondes avant minuit à Paris (le prochain défi). */
export function msUntilNextDay(date: Date = new Date()): number {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: TIME_ZONE,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0);
  const elapsed = (get("hour") * 3600 + get("minute") * 60 + get("second")) * 1000 + date.getMilliseconds();
  return 86_400_000 - elapsed;
}
