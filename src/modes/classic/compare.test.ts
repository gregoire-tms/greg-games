import { describe, expect, it } from "vitest";
import { compareAttribute } from "./compare";
import { classicShareLines } from "./share";
import type { AttributeDef } from "./types";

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

describe("partage", () => {
  it("une ligne par essai, sans dévoiler la réponse", () => {
    const lines = classicShareLines([
      [
        { key: "a", verdict: "wrong", direction: "up", display: "Hornet", values: ["Hornet"] },
        { key: "b", verdict: "partial", direction: null, display: "x", values: ["x"] },
      ],
      [{ key: "a", verdict: "correct", direction: null, display: "Zote", values: ["Zote"] }],
    ]);
    expect(lines).toEqual(["⬆️🟧", "🟩"]);
  });
});
