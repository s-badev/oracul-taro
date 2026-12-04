import { describe, expect, it } from "vitest";
import { ARTICLES, CATEGORIES, articleBySlug } from "@/data/articles";
import { CHAKRAS } from "@/data/misc";
import { crystalBySlug } from "@/data/crystals";
import { tarotBySlug } from "@/data/tarot";
import figure from "@/data/chakra-figure.json";

describe("supplied editorial update", () => {
  it("keeps nine unique articles and three per category", () => {
    expect(ARTICLES).toHaveLength(9);
    expect(new Set(ARTICLES.map(a => a.slug)).size).toBe(9);
    for (const category of CATEGORIES) expect(ARTICLES.filter(a => a.category === category)).toHaveLength(3);
  });
  it("retains the three original articles", () => {
    for (const slug of ["svetlinata-v-praznicite", "tungusskiyat-fenomen", "pentagramata-prez-vekovete"]) expect(articleBySlug(slug)).toBeDefined();
  });
  it("includes the six supplied articles with full bodies and sources", () => {
    for (const slug of ["nestinarstvoto-v-balgari", "ramazan-i-ramazan-bayram", "rakopisat-na-voynich", "misteriyata-na-meri-selest", "anhat-znak-za-zhivot", "labirintat-v-shartar"]) {
      const article = articleBySlug(slug);
      expect(article?.body).toHaveLength(4);
      expect(article?.sources?.length).toBeGreaterThan(0);
      for (const source of article?.sources ?? []) expect(new URL(source.url).protocol).toBe("https:");
    }
  });
  it("uses the exact approved top-left crop", () => {
    expect(figure.crop).toEqual({ left: 105, top: 4, width: 446, height: 590 });
    expect(figure.sourceWidth).toBe(1312);
    expect(figure.sourceHeight).toBe(1199);
  });
  it("uses all seven supplied marker positions and valid related content", () => {
    expect(figure.points).toEqual({ koruna: { x: 49.55, y: 1.19 }, "treto-oko": { x: 50, y: 10.34 }, garlo: { x: 50.45, y: 26.61 }, sarce: { x: 50.45, y: 40.51 }, "slanchev-split": { x: 50.45, y: 55.42 }, sakralna: { x: 50.45, y: 67.97 }, koren: { x: 50.67, y: 80.34 } });
    expect(CHAKRAS).toHaveLength(7);
    for (const chakra of CHAKRAS) {
      expect(Object.keys(figure.points)).toContain(chakra.id);
      for (const slug of chakra.stones) expect(crystalBySlug(slug)).toBeDefined();
      for (const slug of chakra.cards) expect(tarotBySlug(slug)).toBeDefined();
    }
  });
});