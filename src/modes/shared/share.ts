const MAX_LINES = 8;

/** Le texte à coller sur Discord / WhatsApp, sans dévoiler la réponse. */
export function buildShareText(options: {
  universeName: string;
  modeName: string;
  dayKey: string;
  guessCount: number;
  /** Les lignes d'emojis propres au mode (une par essai, ou une seule ligne de carrés…). */
  lines: readonly string[];
  url: string;
  hardcore?: boolean;
}): string {
  const { universeName, modeName, dayKey, guessCount: n, lines, url, hardcore } = options;
  const [y, m, d] = dayKey.split("-");
  const out = [
    `Greg Games · ${universeName} · ${modeName}${hardcore ? " · Hardcore 💀" : ""}`,
    `Défi du ${d}/${m}/${y} : trouvé en ${n} essai${n > 1 ? "s" : ""}`,
    "",
    ...lines.slice(0, MAX_LINES),
  ];
  if (lines.length > MAX_LINES) out.push(`… et ${lines.length - MAX_LINES} de plus`);
  out.push("", url);
  return out.join("\n");
}
