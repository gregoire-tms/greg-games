import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { entityPool, validateClassicConfig } from "@/modes/classic/compare";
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

    const classique = universe.classique;
    if (classique) {
      it(`${universe.name} : les données du mode Classique sont valides`, () => {
        expect(validateClassicConfig(classique)).toEqual([]);
        expect(classique.entities.length).toBeGreaterThanOrEqual(20);
      });

      it(`${universe.name} : le mode normal garde assez de choix`, () => {
        expect(entityPool(classique.entities, false).length).toBeGreaterThanOrEqual(20);
      });

      it(`${universe.name} : chaque image existe dans public/`, () => {
        const missing = classique.entities
          .filter((e) => e.image && !existsSync(join(process.cwd(), "public", e.image)))
          .map((e) => e.image);
        expect(missing).toEqual([]);
      });
    }
  }
});
