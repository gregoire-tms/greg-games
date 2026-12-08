import { describe, expect, it } from "vitest";
import { FIRST_HINT_AT, hintsUnlocked, missesForHint, PIXEL_STEPS, pixelsFor, silhouetteShareLines } from "./reveal";

describe("silhouette", () => {
  it("se précise à chaque essai raté, puis devient nette", () => {
    const steps = PIXEL_STEPS.map((_, i) => pixelsFor(i) as number);
    expect(steps).toEqual([...steps].sort((a, b) => a - b));
    expect(pixelsFor(PIXEL_STEPS.length)).toBeNull();
  });

  it("débloque les indices une fois nette, un tous les deux essais", () => {
    expect(hintsUnlocked(FIRST_HINT_AT - 1)).toBe(0);
    expect(hintsUnlocked(FIRST_HINT_AT)).toBe(1);
    expect(hintsUnlocked(FIRST_HINT_AT + 1)).toBe(1);
    expect(hintsUnlocked(FIRST_HINT_AT + 2)).toBe(2);
    expect(hintsUnlocked(missesForHint(2))).toBe(3);
  });

  it("partage un carré par essai, 10 par ligne", () => {
    expect(silhouetteShareLines(3, true)).toEqual(["🟥🟥🟩"]);
    expect(silhouetteShareLines(12, true)).toEqual(["🟥".repeat(10), "🟥🟩"]);
    expect(silhouetteShareLines(0, false)).toEqual([]);
  });
});
