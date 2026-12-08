import { describe, expect, it } from "vitest";
import { saveIsDone } from "./progress";

describe("défi du jour terminé", () => {
  const day = "2026-12-08";

  it("reconnaît une partie de Classique, Zoom ou Citation", () => {
    expect(saveIsDone({ dayKey: day, targetId: "x", guesses: ["a", "x"], won: true }, day)).toBe(true);
    expect(saveIsDone({ dayKey: day, targetId: "x", guesses: ["a"], won: false }, day)).toBe(false);
  });

  it("reconnaît une série de Carte ou de Quiz", () => {
    expect(saveIsDone({ dayKey: day, ids: ["a", "b"], answers: [1, 2], shown: 2 }, day)).toBe(true);
    expect(saveIsDone({ dayKey: day, ids: ["a", "b"], answers: [1, 2], shown: 1 }, day)).toBe(false);
  });

  it("ignore les autres jours et les sauvegardes abîmées", () => {
    expect(saveIsDone({ dayKey: "2026-12-07", won: true }, day)).toBe(false);
    expect(saveIsDone(null, day)).toBe(false);
    expect(saveIsDone("n'importe quoi", day)).toBe(false);
    expect(saveIsDone({ dayKey: day, ids: [], shown: 0 }, day)).toBe(false);
  });
});
