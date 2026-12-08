import { describe, expect, it } from "vitest";
import { FIRST_HINT_AT, FREE_MISSES, FULL_VIEW, hintsUnlocked, missesForHint, STEPS, viewCenter, viewFor, zoomShareLines } from "./reveal";

describe("zoom", () => {
  it("dézoome et se dépixelise à chaque essai raté, jusqu'à l'image entière", () => {
    const zooms = STEPS.map((_, i) => viewFor(i).zoom);
    expect(zooms).toEqual([...zooms].sort((a, b) => b - a));
    const pixels = STEPS.map((_, i) => viewFor(i).pixels ?? Infinity);
    expect(pixels).toEqual([...pixels].sort((a, b) => a - b));
    expect(viewFor(STEPS.length)).toEqual(FULL_VIEW);
    expect(viewFor(50)).toEqual(FULL_VIEW);
  });

  it("en illimité, laisse un seul essai sur l'image entière", () => {
    expect(viewFor(FREE_MISSES - 1)).toEqual(FULL_VIEW);
    expect(viewFor(FREE_MISSES - 2)).not.toEqual(FULL_VIEW);
  });

  it("part du point de zoom et finit au centre de l'image", () => {
    const focus = { x: 0.2, y: 0.9 };
    expect(viewCenter(100, 200, focus, STEPS[0].zoom)).toEqual({ x: 20, y: 180 });
    expect(viewCenter(100, 200, focus, 1)).toEqual({ x: 50, y: 100 });
  });

  it("débloque les indices une fois l'image entière, un tous les deux essais", () => {
    expect(hintsUnlocked(FIRST_HINT_AT - 1)).toBe(0);
    expect(hintsUnlocked(FIRST_HINT_AT)).toBe(1);
    expect(hintsUnlocked(FIRST_HINT_AT + 1)).toBe(1);
    expect(hintsUnlocked(missesForHint(2))).toBe(3);
  });

  it("partage un carré par essai, 10 par ligne", () => {
    expect(zoomShareLines(3, true)).toEqual(["🟥🟥🟩"]);
    expect(zoomShareLines(12, true)).toEqual(["🟥".repeat(10), "🟥🟩"]);
    expect(zoomShareLines(0, false)).toEqual([]);
  });
});
