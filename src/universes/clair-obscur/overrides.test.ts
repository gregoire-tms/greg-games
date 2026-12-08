import { describe, expect, it } from "vitest";
import { NEVRONS } from "./data";
import { OVERRIDES } from "./overrides";

describe("Clair Obscur : corrections", () => {
  it("ne visent que des Nevrons qui existent", () => {
    const ids = new Set(NEVRONS.map((n) => n.id));
    expect(Object.keys(OVERRIDES).filter((id) => !ids.has(id))).toEqual([]);
  });
});
