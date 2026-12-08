import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { validateClassicConfig } from "@/modes/classic/compare";
import { entityPool } from "@/modes/shared/search";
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

      it(`${universe.name} : chaque image du mode Classique existe dans public/`, () => {
        const missing = classique.entities
          .filter((e) => e.image && !existsSync(join(process.cwd(), "public", e.image)))
          .map((e) => e.image);
        expect(missing).toEqual([]);
      });
    }

    const silhouette = universe.silhouette;
    if (silhouette) {
      it(`${universe.name} : le mode Silhouette a assez de personnages et des ids uniques`, () => {
        const ids = silhouette.entities.map((e) => e.id);
        expect(new Set(ids).size).toBe(ids.length);
        expect(entityPool(silhouette.entities, false).length).toBeGreaterThanOrEqual(20);
      });

      it(`${universe.name} : chaque silhouette existe dans public/ sans dévoiler la réponse`, () => {
        const files = silhouette.entities.flatMap((e) => [e.silhouette, e.full, e.image ?? ""]).filter(Boolean);
        expect(files.filter((f) => !existsSync(join(process.cwd(), "public", f)))).toEqual([]);
        expect(silhouette.entities.filter((e) => e.silhouette.includes(e.id)).map((e) => e.id)).toEqual([]);
      });
    }
  }
});
