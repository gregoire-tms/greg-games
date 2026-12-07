/** Tirage au hasard (mode illimité). À n'appeler que côté navigateur. */
export function randomItem<T>(items: readonly T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}
