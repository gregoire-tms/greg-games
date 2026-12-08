import { describe, expect, it } from "vitest";
import { OVERRIDES } from "./overrides";
import wiki from "./wiki.json";

describe("Hollow Knight : corrections", () => {
  it("ne visent que des personnages qui existent", () => {
    const ids = new Set(wiki.map((e) => e.id));
    expect(Object.keys(OVERRIDES).filter((id) => !ids.has(id))).toEqual([]);
  });
});
