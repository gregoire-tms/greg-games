import { describe, expect, it } from "vitest";
import { carteShareLines, carteVariants, dailyPlaces, guessPoints, MAX_POINTS, ofName, ofNames, roundPoints, ROUNDS, verdict } from "./score";
import type { CarteConfig } from "./types";

const place = (id: string, x: number, y: number) => ({ id, picture: `/${id}.webp`, x, y });
const config: CarteConfig = {
  maps: [
    { id: "a", name: "Hallownest", label: "Hollow Knight", src: "/a.webp", width: 1000, height: 500, places: [place("a1", 100, 100), place("a2", 900, 400)] },
    { id: "b", name: "Pharloom", label: "Silksong", src: "/b.webp", width: 2000, height: 1000, places: [place("b1", 50, 50)] },
  ],
};

describe("mode carte : plusieurs cartes", () => {
  it("propose chaque carte seule, puis les deux mélangées", () => {
    const variants = carteVariants(config);
    expect(variants.map((v) => [v.id, v.label, v.places.length])).toEqual([
      ["a", "Hollow Knight", 2],
      ["b", "Silksong", 1],
      ["mix", "Les deux", 3],
    ]);
    expect(variants[2].places.map((p) => p.map)).toEqual(["a", "a", "b"]);
    expect(carteVariants({ maps: [config.maps[0]] }).map((v) => v.id)).toEqual(["a"]);
  });

  it("ne donne rien sur la mauvaise carte ou sans repère, sinon selon la distance sur la bonne carte", () => {
    const [, , mix] = carteVariants(config);
    const b1 = mix.places[2];
    expect(guessPoints(b1, { map: "b", x: 50, y: 50 }, mix.maps)).toBe(MAX_POINTS);
    expect(guessPoints(b1, { map: "a", x: 50, y: 50 }, mix.maps)).toBe(0);
    expect(guessPoints(b1, null, mix.maps)).toBe(0);
    // La distance compte par rapport à la largeur de la carte du lieu.
    expect(guessPoints(b1, { map: "b", x: 250, y: 50 }, mix.maps)).toBe(roundPoints(200, 2000));
  });

  it("nomme une ou plusieurs cartes", () => {
    expect(ofNames(["Hallownest"])).toBe("d’Hallownest");
    expect(ofNames(["Hallownest", "Pharloom"])).toBe("d’Hallownest et de Pharloom");
  });
});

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
