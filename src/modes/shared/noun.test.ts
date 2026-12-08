import { describe, expect, it } from "vitest";
import { capitalize, noun } from "./noun";

describe("noun", () => {
  it("accorde au masculin", () => {
    const n = noun("personnage");
    expect([n.the, n.a, n.ofThe, n.ofA, n.none]).toEqual([
      "le personnage",
      "un personnage",
      "du personnage",
      "d'un personnage",
      "aucun personnage",
    ]);
  });

  it("accorde au féminin", () => {
    const n = noun("carte", true);
    expect([n.the, n.a, n.ofThe, n.ofA, n.none]).toEqual(["la carte", "une carte", "de la carte", "d'une carte", "aucune carte"]);
  });

  it("élide devant une voyelle", () => {
    expect(noun("arme", true).the).toBe("l'arme");
    expect(noun("objet").ofThe).toBe("de l'objet");
  });

  it("met une majuscule", () => {
    expect(capitalize("une carte")).toBe("Une carte");
  });
});
