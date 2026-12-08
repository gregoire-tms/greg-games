import { describe, expect, it } from "vitest";
import { entityPool, normalize, searchEntities } from "./search";
import { buildShareText, squareShareLines } from "./share";
import { currentStreak, EMPTY_STATS, recordWin } from "./stats";
import type { GuessEntity } from "./types";

describe("recherche", () => {
  const entities: GuessEntity[] = [
    { id: "zote", name: "Zote the Mighty", aliases: ["Zote le Puissant"] },
    { id: "gpz", name: "Grey Prince Zote" },
    { id: "pk", name: "The Pale King", aliases: ["Roi Pâle"] },
  ];

  it("ignore accents et majuscules", () => {
    expect(normalize("Roi PÂLE")).toBe("roi pale");
    expect(searchEntities(entities, "roi pale").map((e) => e.id)).toEqual(["pk"]);
  });

  it("met d'abord les noms qui commencent par la recherche", () => {
    expect(searchEntities(entities, "zo").map((e) => e.id)).toEqual(["zote", "gpz"]);
  });

  it("exclut les noms déjà proposés", () => {
    expect(searchEntities(entities, "zo", new Set(["zote"])).map((e) => e.id)).toEqual(["gpz"]);
  });
});

describe("mode hardcore", () => {
  const entities: GuessEntity[] = [
    { id: "a", name: "A" },
    { id: "b", name: "B", hardcoreOnly: true },
  ];

  it("le mode normal écarte les personnages obscurs", () => {
    expect(entityPool(entities, false).map((e) => e.id)).toEqual(["a"]);
  });

  it("le mode hardcore les garde tous", () => {
    expect(entityPool(entities, true)).toBe(entities);
  });
});

describe("séries", () => {
  it("augmente si on gagne deux jours de suite, repart à 1 sinon", () => {
    let s = recordWin(EMPTY_STATS, "2026-12-07");
    s = recordWin(s, "2026-12-08");
    expect(s).toMatchObject({ wins: 2, streak: 2, maxStreak: 2 });
    s = recordWin(s, "2026-12-08");
    expect(s.wins).toBe(2);
    s = recordWin(s, "2026-12-11");
    expect(s).toMatchObject({ wins: 3, streak: 1, maxStreak: 2 });
  });

  it("affiche 0 si un jour a été raté", () => {
    const s = recordWin(EMPTY_STATS, "2026-12-01");
    expect(currentStreak(s, "2026-12-02")).toBe(1);
    expect(currentStreak(s, "2026-12-03")).toBe(0);
  });
});

describe("partage", () => {
  const base = { universeName: "Hollow Knight", modeName: "Classique", dayKey: "2026-12-08", url: "https://example.com" };

  it("donne le jour, le nombre d'essais et les lignes du mode", () => {
    const text = buildShareText({ ...base, guessCount: 2, lines: ["⬆️🟧", "🟩"] });
    expect(text.split("\n")).toEqual([
      "Greg Games · Hollow Knight · Classique",
      "Défi du 08/12/2026 : trouvé en 2 essais",
      "",
      "⬆️🟧",
      "🟩",
      "",
      "https://example.com",
    ]);
  });

  it("coupe après 8 lignes", () => {
    const text = buildShareText({ ...base, guessCount: 10, lines: Array(10).fill("🟥") });
    expect(text).toContain("… et 2 de plus");
  });

  it("signale le mode hardcore", () => {
    const text = buildShareText({ ...base, guessCount: 1, lines: [], hardcore: true });
    expect(text.split("\n")[0]).toBe("Greg Games · Hollow Knight · Classique · Hardcore 💀");
  });
});

describe("partage en carrés", () => {
  it("un carré par essai, 10 par ligne", () => {
    expect(squareShareLines(3, true)).toEqual(["🟥🟥🟩"]);
    expect(squareShareLines(12, true)).toEqual(["🟥".repeat(10), "🟥🟩"]);
    expect(squareShareLines(0, false)).toEqual([]);
  });
});
