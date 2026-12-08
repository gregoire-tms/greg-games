import type { GuessEntity } from "./types";

/** Minuscules, sans accents ni ponctuation : « Zote le Puissant » → « zote le puissant ». */
export function normalize(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/** Les entités jouables : toutes en mode hardcore, sans les plus obscures sinon. */
export function entityPool<E extends GuessEntity>(entities: readonly E[], hardcore: boolean): readonly E[] {
  return hardcore ? entities : entities.filter((e) => !e.hardcoreOnly);
}

/** Les entités dont le nom ou un alias contient la recherche, celles qui commencent par elle en premier. */
export function searchEntities<E extends GuessEntity>(
  entities: readonly E[],
  query: string,
  excludeIds: ReadonlySet<string> = new Set(),
  limit = 8,
): E[] {
  const q = normalize(query);
  if (!q) return [];
  const scored: { entity: E; score: number }[] = [];
  for (const entity of entities) {
    if (excludeIds.has(entity.id)) continue;
    const names = [entity.name, ...(entity.aliases ?? [])].map(normalize);
    if (names.some((n) => n.startsWith(q))) scored.push({ entity, score: 0 });
    else if (names.some((n) => n.split(" ").some((w) => w.startsWith(q)))) scored.push({ entity, score: 1 });
    else if (names.some((n) => n.includes(q))) scored.push({ entity, score: 2 });
  }
  return scored
    .sort((a, b) => a.score - b.score || a.entity.name.localeCompare(b.entity.name, "fr"))
    .slice(0, limit)
    .map((s) => s.entity);
}
