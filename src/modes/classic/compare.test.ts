import { describe, expect, it } from "vitest";
import { compareAttribute, entityPool, normalize, searchEntities } from "./compare";
import { buildShareText } from "./share";
import { currentStreak, EMPTY_STATS, recordWin } from "./stats";
import type { AttributeDef, Entity } from "./types";

const multi: AttributeDef = { key: "zones", label: "Zones", type: "multi" };
const ordinal: AttributeDef = { key: "c", label: "C", type: "ordinal", order: ["a", "b", "c"] };
const num: AttributeDef = { key: "elixir", label: "Élixir", type: "number" };
const exact: AttributeDef = { key: "g", label: "G", type: "exact" };

describe("compareAttribute", () => {
  it("exact : juste ou faux", () => {
    expect(compareAttribute(exact, "x", "x").verdict).toBe("correct");
    expect(compareAttribute(exact, "x", "y").verdict).toBe("wrong");
  });

  it("multi : vert si identique (ordre ignoré), orange si en partie, rouge sinon", () => {
    expect(compareAttribute(multi, ["a", "b"], ["b", "a"]).verdict).toBe("correct");
    expect(compareAttribute(multi, ["a", "b"], ["b", "c"]).verdict).toBe("partial");
    expect(compareAttribute(multi, ["a"], ["a", "b"]).verdict).toBe("partial");
    expect(compareAttribute(multi, ["a"], ["c"]).verdict).toBe("wrong");
  });

  it("ordinal : flèche vers la réponse", () => {
    expect(compareAttribute(ordinal, "a", "c")).toEqual({ verdict: "wrong", direction: "up" });
    expect(compareAttribute(ordinal, "c", "b")).toEqual({ verdict: "wrong", direction: "down" });
    expect(compareAttribute(ordinal, "b", "b")).toEqual({ verdict: "correct", direction: null });
  });

  it("number : flèche vers la réponse", () => {
    expect(compareAttribute(num, 3, 5)).toEqual({ verdict: "wrong", direction: "up" });
    expect(compareAttribute(num, 7, 5)).toEqual({ verdict: "wrong", direction: "down" });
    expect(compareAttribute(num, 5, 5)).toEqual({ verdict: "correct", direction: null });
  });
});

describe("recherche", () => {
  const entities: Entity[] = [
    { id: "zote", name: "Zote the Mighty", aliases: ["Zote le Puissant"], attrs: {} },
    { id: "gpz", name: "Grey Prince Zote", attrs: {} },
    { id: "pk", name: "The Pale King", aliases: ["Roi Pâle"], attrs: {} },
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
  it("ne dévoile pas la réponse", () => {
    const text = buildShareText({
      universeName: "Hollow Knight",
      dayKey: "2026-12-08",
      rows: [
        [
          { key: "a", verdict: "wrong", direction: "up", display: "Hornet", values: ["Hornet"] },
          { key: "b", verdict: "partial", direction: null, display: "x", values: ["x"] },
        ],
        [{ key: "a", verdict: "correct", direction: null, display: "Zote", values: ["Zote"] }],
      ],
      url: "https://example.com",
    });
    expect(text).toContain("Défi du 08/12/2026 : trouvé en 2 essais");
    expect(text).toContain("⬆️🟧");
    expect(text).not.toContain("Hornet");
    expect(text).not.toContain("Hardcore");
  });

  it("signale le mode hardcore", () => {
    const text = buildShareText({ universeName: "Hollow Knight", dayKey: "2026-12-08", rows: [], url: "", hardcore: true });
    expect(text.split("\n")[0]).toBe("Greg Games · Hollow Knight · Classique · Hardcore 💀");
  });
});

describe("mode hardcore", () => {
  const entities: Entity[] = [
    { id: "a", name: "A", attrs: {} },
    { id: "b", name: "B", attrs: {}, hardcoreOnly: true },
  ];

  it("le mode normal écarte les personnages obscurs", () => {
    expect(entityPool(entities, false).map((e) => e.id)).toEqual(["a"]);
  });

  it("le mode hardcore les garde tous", () => {
    expect(entityPool(entities, true)).toBe(entities);
  });
});
