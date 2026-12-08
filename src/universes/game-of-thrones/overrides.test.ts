import { describe, expect, it } from "vitest";
import { CHARACTERS } from "./characters";
import { OVERRIDES } from "./overrides";

describe("Game of Thrones : corrections", () => {
  it("ne visent que des personnages qui existent", () => {
    const ids = new Set(CHARACTERS.map((c) => c.id));
    expect(Object.keys(OVERRIDES).filter((id) => !ids.has(id))).toEqual([]);
  });
});
