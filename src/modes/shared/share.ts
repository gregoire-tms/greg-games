const MAX_LINES = 8;

/** Un carré rouge par essai raté, vert pour le bon, 10 par ligne. */
export function squareShareLines(guessCount: number, won: boolean): string[] {
  const squares = [...Array(Math.max(0, guessCount - (won ? 1 : 0))).fill("🟥"), ...(won ? ["🟩"] : [])];
  const lines: string[] = [];
  for (let i = 0; i < squares.length; i += 10) lines.push(squares.slice(i, i + 10).join(""));
  return lines;
}

/** Le texte à coller sur Discord / WhatsApp, sans dévoiler la réponse. */
export function buildShareText(options: {
  universeName: string;
  modeName: string;
  dayKey: string;
  guessCount: number;
  /** Remplace « trouvé en N essais » (ex. un score). */
  result?: string;
  /** Les lignes d'emojis propres au mode (une par essai, ou une seule ligne de carrés…). */
  lines: readonly string[];
  url: string;
  hardcore?: boolean;
}): string {
  const { universeName, modeName, dayKey, guessCount: n, result, lines, url, hardcore } = options;
  const [y, m, d] = dayKey.split("-");
  const out = [
    `Greg Games · ${universeName} · ${modeName}${hardcore ? " · Hardcore 💀" : ""}`,
    `Défi du ${d}/${m}/${y} : ${result ?? `trouvé en ${n} essai${n > 1 ? "s" : ""}`}`,
    "",
    ...lines.slice(0, MAX_LINES),
  ];
  if (lines.length > MAX_LINES) out.push(`… et ${lines.length - MAX_LINES} de plus`);
  out.push("", url);
  return out.join("\n");
}
