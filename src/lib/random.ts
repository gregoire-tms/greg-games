/** Tirage au hasard (mode illimité). À n'appeler que côté navigateur. */
export function randomItem<T>(items: readonly T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

/** `count` éléments distincts au hasard. À n'appeler que côté navigateur. */
export function randomSample<T>(items: readonly T[], count: number): T[] {
  const pool = [...items];
  const out: T[] = [];
  while (out.length < count && pool.length > 0) out.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
  return out;
}
