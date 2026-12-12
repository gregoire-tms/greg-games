import { loadJSON, storageKeys } from "@/lib/storage";

/**
 * Le défi du jour d'un mode est-il terminé ? Lit les sauvegardes du navigateur
 * (côté client uniquement), quel que soit le mode :
 * - DailyGame (Classique, Zoom, Citation) : `{ dayKey, won, gaveUp }`, une
 *   sauvegarde en mode normal et une en hardcore ;
 * - séries (Carte, Quiz) : `{ dayKey, ids, shown }`, une sauvegarde par
 *   variante (chaque carte du mode Carte…).
 */
export function dailyDone(universeId: string, modeId: string, dayKey: string): boolean {
  const prefix = `gg:${universeId}:${modeId}:`;
  return storageKeys(prefix)
    .filter((key) => /(^|:)daily$/.test(key.slice(prefix.length)))
    .some((key) => saveIsDone(loadJSON<unknown>(key, null), dayKey));
}

/** Une sauvegarde de défi du jour (l'un ou l'autre format) est-elle terminée ? */
export function saveIsDone(save: unknown, dayKey: string): boolean {
  if (!save || typeof save !== "object") return false;
  const s = save as { dayKey?: unknown; won?: unknown; gaveUp?: unknown; ids?: unknown; shown?: unknown };
  if (s.dayKey !== dayKey) return false;
  if (s.won === true || s.gaveUp === true) return true;
  return Array.isArray(s.ids) && s.ids.length > 0 && typeof s.shown === "number" && s.shown >= s.ids.length;
}
