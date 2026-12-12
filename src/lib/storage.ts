/**
 * Sauvegarde locale (dans le navigateur du joueur). Peut être indisponible
 * (navigation privée, stockage bloqué) : on ne plante jamais, on retombe sur
 * la valeur par défaut.
 */

export function loadJSON<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

/** Les clés sauvegardées qui commencent par `prefix`. */
export function storageKeys(prefix: string): string[] {
  try {
    return Object.keys(window.localStorage).filter((key) => key.startsWith(prefix));
  } catch {
    return [];
  }
}

export function saveJSON(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Stockage indisponible : la partie continue sans sauvegarde.
  }
}
