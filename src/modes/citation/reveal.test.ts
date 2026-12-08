import { describe, expect, it } from "vitest";
import { firstHintAt, hintsUnlocked, MAX_QUOTES, missesForHint, missesForQuote, pickQuotes, quotesShown } from "./reveal";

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
    const first = firstHintAt(MAX_QUOTES);
    expect(first).toBe(missesForQuote(MAX_QUOTES - 1) + 1);
    expect(hintsUnlocked(first - 1, MAX_QUOTES)).toBe(0);
    expect(hintsUnlocked(first, MAX_QUOTES)).toBe(1);
    expect(missesForHint(1, MAX_QUOTES)).toBeGreaterThan(first);
  });

  it("donne les indices plus tôt quand il n'y a qu'une réplique (ou une description)", () => {
    expect(firstHintAt(1)).toBe(1);
    expect(hintsUnlocked(0, 1)).toBe(0);
    expect(hintsUnlocked(1, 1)).toBe(1);
    expect(firstHintAt(2)).toBeLessThan(firstHintAt(3));
  });
});
