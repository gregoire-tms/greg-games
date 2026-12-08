import type { CellResult } from "./types";

function cellEmoji(cell: CellResult): string {
  if (cell.verdict === "correct") return "🟩";
  if (cell.verdict === "partial") return "🟧";
  if (cell.direction === "up") return "⬆️";
  if (cell.direction === "down") return "⬇️";
  return "🟥";
}

/** Une ligne d'emojis par essai, dans l'ordre où ils ont été joués. */
export function classicShareLines(rows: readonly (readonly CellResult[])[]): string[] {
  return rows.map((row) => row.map(cellEmoji).join(""));
}
