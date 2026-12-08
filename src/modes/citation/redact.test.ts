import { describe, expect, it } from "vitest";
import { redact } from "./redact";

describe("redact", () => {
  it("masque les mots du nom, au pluriel comme au singulier", () => {
    expect(redact("Le molosse de lave est une créature volante.", ["Molosse de lave"])).toBe("Le […] de […] est une créature volante.");
    expect(redact("Les roses sont rouges et les gargouilles sont bleues.", ["Gargouilles"])).toBe(
      "Les roses sont rouges et les […] sont bleues.",
    );
    expect(redact("Fait surgir trois gobelins.", ["Fût à gobelins"])).toBe("Fait surgir trois […].");
  });

  it("ignore les accents et la casse, et ne laisse qu'un masque pour un nom composé", () => {
    expect(redact("Grâce à son pack, l'Électro-géant étourdit.", ["Électro-géant", "Electro Giant"])).toBe("Grâce à son pack, l'[…] étourdit.");
  });

  it("garde les petits mots et le reste du texte", () => {
    expect(redact("Le chevalier de la table.", ["Chevalier d'or"])).toBe("Le […] de la table.");
    expect(redact("Rien à voir ici.", ["Golem"])).toBe("Rien à voir ici.");
  });
});
