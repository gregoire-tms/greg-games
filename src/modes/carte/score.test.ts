import { describe, expect, it } from "vitest";
import { carteShareLines, dailyPlaces, MAX_POINTS, ofName, roundPoints, ROUNDS, verdict } from "./score";

describe("mode carte", () => {
  const W = 4000;

  it("donne le maximum tout près, puis de moins en moins avec la distance", () => {
    expect(roundPoints(0, W)).toBe(MAX_POINTS);
    expect(roundPoints(W * 0.01, W)).toBe(MAX_POINTS);
    const far = [0.02, 0.05, 0.1, 0.3, 1].map((d) => roundPoints(d * W, W));
    expect(far).toEqual([...far].sort((a, b) => b - a));
    expect(far[0]).toBeLessThan(MAX_POINTS);
    expect(far[0]).toBeGreaterThan(4000);
    expect(far.at(-1)).toBeLessThan(100);
  });

  it("ne dépend pas de la taille de l'image de la carte", () => {
    expect(roundPoints(200, 4000)).toBe(roundPoints(100, 2000));
  });

  it("tire des lieux différents chaque jour, sans répétition dans un cycle", () => {
    const items = Array.from({ length: 50 }, (_, i) => i);
    const days = ["2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04", "2026-12-05"];
    const picks = days.map((d) => dailyPlaces(items, "test:carte", d));
    for (const p of picks) expect(new Set(p).size).toBe(ROUNDS);
    expect(dailyPlaces(items, "test:carte", days[0])).toEqual(picks[0]);
    expect(new Set(picks.flat()).size).toBeGreaterThan(ROUNDS * 3);
  });

  it("partage un carré par lieu", () => {
    expect(carteShareLines([5000, 4200, 2500, 900, 10])).toEqual(["🟩🟩🟨🟧🟥"]);
    expect(verdict(MAX_POINTS)).toBe("Pile au bon endroit !");
    expect(ofName("Hallownest")).toBe("d’Hallownest");
    expect(ofName("Pharloom")).toBe("de Pharloom");
  });
});
