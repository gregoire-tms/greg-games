import { describe, expect, it } from "vitest";
import { validateClassicConfig } from "@/modes/classic/compare";
import { UNIVERSES } from ".";

describe("univers", () => {
  it("ont des identifiants uniques", () => {
    const ids = UNIVERSES.map((u) => u.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  for (const universe of UNIVERSES) {
    if (universe.modes.classique) {
      it(`${universe.name} : le mode Classique a ses données`, () => {
        expect(universe.classique).toBeDefined();
      });
    }

    if (universe.classique) {
      it(`${universe.name} : les données du mode Classique sont valides`, () => {
        expect(validateClassicConfig(universe.classique!)).toEqual([]);
        expect(universe.classique!.entities.length).toBeGreaterThanOrEqual(20);
      });
    }
  }
});
