import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { validateClassicConfig } from "@/modes/classic/compare";
import { entityPool, normalize } from "@/modes/shared/search";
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

    const zoom = universe.zoom;
    if (zoom) {
      it(`${universe.name} : le mode Zoom a assez de personnages, des ids uniques et des points de zoom valides`, () => {
        const ids = zoom.entities.map((e) => e.id);
        expect(new Set(ids).size).toBe(ids.length);
        expect(entityPool(zoom.entities, false).length).toBeGreaterThanOrEqual(20);
        const outside = zoom.entities.filter((e) => [e.focus.x, e.focus.y].some((v) => !(v >= 0 && v <= 1)));
        expect(outside.map((e) => e.id)).toEqual([]);
      });

      it(`${universe.name} : chaque image du mode Zoom existe dans public/ sans dévoiler la réponse`, () => {
        const files = zoom.entities.flatMap((e) => [e.picture, e.image ?? ""]).filter(Boolean);
        expect(files.filter((f) => !existsSync(join(process.cwd(), "public", f)))).toEqual([]);
        expect(zoom.entities.filter((e) => e.picture.includes(e.id)).map((e) => e.id)).toEqual([]);
      });
    }

    for (const [modeName, citation] of [
      ["Citation", universe.citation],
      ["Description", universe.description],
    ] as const) {
      if (!citation) continue;
      it(`${universe.name} : le mode ${modeName} a assez d'entités, des ids uniques et des textes`, () => {
        const ids = citation.entities.map((e) => e.id);
        expect(new Set(ids).size).toBe(ids.length);
        expect(entityPool(citation.entities, false).length).toBeGreaterThanOrEqual(20);
        expect(citation.entities.filter((e) => e.quotes.length === 0).map((e) => e.id)).toEqual([]);
      });

      it(`${universe.name} : en mode ${modeName}, aucun texte ne contient le nom à deviner`, () => {
        const words = (s: string) => normalize(s).split(/[^a-z0-9]+/).filter((w) => w.length >= 4);
        const leaks = citation.entities.flatMap((e) => {
          const names = new Set(words(e.name));
          return e.quotes.filter((q) => words(q).some((w) => names.has(w))).map((q) => `${e.id} : ${q}`);
        });
        expect(leaks).toEqual([]);
      });
    }

    const quiz = universe.quiz;
    if (quiz) {
      it(`${universe.name} : le mode Quiz a assez de questions, des ids uniques et des choix valides`, () => {
        const ids = quiz.questions.map((q) => q.id);
        expect(new Set(ids).size).toBe(ids.length);
        expect(quiz.questions.length).toBeGreaterThanOrEqual(50);
        const bad = quiz.questions.filter((q) => {
          const choices = [q.answer, ...q.wrong];
          return q.wrong.length < 3 || new Set(choices).size !== choices.length || choices.some((c) => !c.trim());
        });
        expect(bad.map((q) => q.id)).toEqual([]);
      });

      it(`${universe.name} : chaque image du Quiz existe dans public/`, () => {
        const files = quiz.questions.flatMap((q) => (q.image ? [q.image] : []));
        expect(files.filter((f) => !existsSync(join(process.cwd(), "public", f)))).toEqual([]);
      });
    }

    const carte = universe.carte;
    if (carte) {
      it(`${universe.name} : le mode Carte a des cartes et des lieux aux ids uniques (même d'une carte à l'autre)`, () => {
        expect(carte.maps.length).toBeGreaterThan(0);
        const mapIds = carte.maps.map((m) => m.id);
        expect(new Set(mapIds).size).toBe(mapIds.length);
        expect(mapIds).not.toContain("mix");
        const ids = carte.maps.flatMap((m) => m.places.map((p) => p.id));
        expect(new Set(ids).size).toBe(ids.length);
      });

      for (const map of carte.maps) {
        it(`${universe.name} : la carte ${map.name} a assez de lieux, tous sur la carte`, () => {
          expect(map.places.length).toBeGreaterThanOrEqual(50);
          const outside = map.places.filter((p) => !(p.x >= 0 && p.x <= map.width && p.y >= 0 && p.y <= map.height));
          expect(outside.map((p) => p.id)).toEqual([]);
        });

        it(`${universe.name} : la carte ${map.name} et chaque capture existent dans public/ sans dévoiler la réponse`, () => {
          const files = [map.src, ...map.places.map((p) => p.picture)];
          expect(files.filter((f) => !existsSync(join(process.cwd(), "public", f)))).toEqual([]);
          expect(map.places.filter((p) => p.picture.includes(p.id)).map((p) => p.id)).toEqual([]);
        });
      }
    }
  }
});
