import { describe, expect, it } from "vitest";
import { crystalBySlug, CRYSTALS } from "@/data/crystals";
import { TAROT } from "@/data/tarot";
import { dailyPicks } from "@/lib/daily";

describe("content rules", () => {
  it("selenite, malachite and pyrite are never water-safe", () => {
    for (const s of ["selenit", "malahit", "pirit"]) expect(crystalBySlug(s)!.waterSafe).toBe(false);
  });
  it("has 22 major arcana and 20 stones", () => {
    expect(TAROT).toHaveLength(22);
    expect(CRYSTALS).toHaveLength(20);
  });
  it("daily picks are the same all day and differ by date", () => {
    const a = dailyPicks(new Date(2026, 10, 5, 0, 1));
    const b = dailyPicks(new Date(2026, 10, 5, 23, 59));
    expect(a).toEqual(b);
    const days = new Set(Array.from({ length: 10 }, (_, i) => dailyPicks(new Date(2026, 10, 5 + i)).card.slug));
    expect(days.size).toBeGreaterThan(1);
  });
});
