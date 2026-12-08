import { describe, expect, it } from "vitest";
import { choicesOf, isRight, pickWrong, quizShareLines, quizVerdict } from "./rules";

describe("quiz", () => {
  const q = { id: "royaume", prompt: "Le royaume ?", answer: "Hallownest", wrong: ["Pharloom", "Dirtmouth", "Godhome"] };

  it("mélange les choix, toujours de la même façon pour une question", () => {
    expect(choicesOf(q)).toEqual(choicesOf(q));
    expect([...choicesOf(q)].sort()).toEqual([q.answer, ...q.wrong].sort());
    expect(isRight(q, "Hallownest")).toBe(true);
    expect(isRight(q, "Pharloom")).toBe(false);
  });

  it("tire des mauvaises réponses distinctes, sans la bonne", () => {
    const wrong = pickWrong(["a", "b", "b", "c", "d", "e"], ["a"], "seed");
    expect(wrong).toHaveLength(3);
    expect(new Set(wrong).size).toBe(3);
    expect(wrong).not.toContain("a");
    expect(pickWrong(["a", "b", "c", "d"], ["a"], "seed")).toEqual(pickWrong(["a", "b", "c", "d"], ["a"], "seed"));
  });

  it("partage un carré par question", () => {
    expect(quizShareLines([true, false, true])).toEqual(["🟩🟥🟩"]);
    expect(quizVerdict(10, 10)).toBe("Sans faute !");
    expect(quizVerdict(2, 10)).toBe("Il faut réviser…");
  });
});
