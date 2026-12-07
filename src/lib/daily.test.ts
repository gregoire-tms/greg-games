import { describe, expect, it } from "vitest";
import { dayNumber, getDayKey, msUntilNextDay, pickDaily, shiftDayKey } from "./daily";

describe("défi du jour", () => {
  const items = Array.from({ length: 30 }, (_, i) => `item-${i}`);

  it("utilise l'heure de Paris", () => {
    // 23h30 UTC le 7 décembre = 0h30 le 8 décembre à Paris.
    expect(getDayKey(new Date("2026-12-07T23:30:00Z"))).toBe("2026-12-08");
    expect(getDayKey(new Date("2026-12-07T22:30:00Z"))).toBe("2026-12-07");
  });

  it("donne la même réponse pour le même jour", () => {
    expect(pickDaily(items, "hk:classique", "2026-12-08")).toBe(pickDaily(items, "hk:classique", "2026-12-08"));
  });

  it("ne répète aucune réponse sur un cycle complet", () => {
    const start = dayNumber("2026-12-08");
    const cycleStart = shiftDayKey("2026-12-08", -(start % items.length));
    const picks = items.map((_, i) => pickDaily(items, "hk:classique", shiftDayKey(cycleStart, i)));
    expect(new Set(picks).size).toBe(items.length);
  });

  it("change selon l'univers", () => {
    const days = Array.from({ length: 10 }, (_, i) => shiftDayKey("2026-12-01", i));
    const a = days.map((d) => pickDaily(items, "hk:classique", d));
    const b = days.map((d) => pickDaily(items, "cr:classique", d));
    expect(a).not.toEqual(b);
  });

  it("calcule le temps avant minuit à Paris", () => {
    // 22h00 UTC = 23h00 à Paris en hiver : il reste 1 heure.
    expect(msUntilNextDay(new Date("2026-12-07T22:00:00Z"))).toBe(3_600_000);
  });
});
