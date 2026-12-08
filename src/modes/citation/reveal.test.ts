import { describe, expect, it } from "vitest";
import { FIRST_HINT_AT, hintsUnlocked, MAX_QUOTES, missesForQuote, pickQuotes, quotesShown } from "./reveal";

describe("citation", () => {
  const quotes = ["a", "b", "c", "d", "e"];

  it("tire toujours les mêmes répliques pour une même partie, différentes d'une partie à l'autre", () => {
    expect(pickQuotes(quotes, "2026-12-08", "zote")).toEqual(pickQuotes(quotes, "2026-12-08", "zote"));
    expect(pickQuotes(quotes, "2026-12-08", "zote")).toHaveLength(MAX_QUOTES);
    const seen = new Set(["1", "2", "3", "4", "5", "6"].map((s) => pickQuotes(quotes, s, "zote")[0]));
    expect(seen.size).toBeGreaterThan(1);
  });

  it("dévoile une réplique de plus tous les 3 essais ratés, sans dépasser celles qui existent", () => {
    expect(quotesShown(0, 5)).toBe(1);
    expect(quotesShown(missesForQuote(1) - 1, 5)).toBe(1);
    expect(quotesShown(missesForQuote(1), 5)).toBe(2);
    expect(quotesShown(50, 5)).toBe(MAX_QUOTES);
    expect(quotesShown(50, 1)).toBe(1);
  });

  it("débloque les indices après toutes les répliques", () => {
    expect(FIRST_HINT_AT).toBeGreaterThan(missesForQuote(MAX_QUOTES - 1));
    expect(hintsUnlocked(FIRST_HINT_AT - 1)).toBe(0);
    expect(hintsUnlocked(FIRST_HINT_AT)).toBe(1);
  });
});
