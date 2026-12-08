import type { CellResult } from "./types";

const MAX_ROWS = 8;

function cellEmoji(cell: CellResult): string {
  if (cell.verdict === "correct") return "🟩";
  if (cell.verdict === "partial") return "🟧";
  if (cell.direction === "up") return "⬆️";
  if (cell.direction === "down") return "⬇️";
  return "🟥";
}

/** Le texte à coller sur Discord / WhatsApp, sans dévoiler la réponse. */
export function buildShareText(options: {
  universeName: string;
  dayKey: string;
  /** Une ligne par essai, dans l'ordre où ils ont été joués. */
  rows: readonly (readonly CellResult[])[];
  url: string;
  hardcore?: boolean;
}): string {
  const { universeName, dayKey, rows, url, hardcore } = options;
  const [y, m, d] = dayKey.split("-");
  const n = rows.length;
  const lines = [
    `Greg Games · ${universeName} · Classique${hardcore ? " · Hardcore 💀" : ""}`,
    `Défi du ${d}/${m}/${y} : trouvé en ${n} essai${n > 1 ? "s" : ""}`,
    "",
    ...rows.slice(0, MAX_ROWS).map((row) => row.map(cellEmoji).join("")),
  ];
  if (n > MAX_ROWS) lines.push(`… et ${n - MAX_ROWS} de plus`);
  lines.push("", url);
  return lines.join("\n");
}
