import { describe, expect, it } from "vitest";
import { composeReading } from "@/lib/tarot-reading";
import { draw } from "@/lib/tarot-draw";
import { TAROT } from "@/data/tarot";

// Elements: Огън imperatorat, silata, kulata · Вода zhrichkata, lunata · Въздух glupakat, magyosnikat · Земя imperatricata, svetat
const up = (slug: string) => ({ slug, reversed: false });
const rev = (slug: string) => ({ slug, reversed: true });
const card = (slug: string) => TAROT.find((c) => c.slug === slug)!;
const read = (...d: { slug: string; reversed: boolean }[]) => {
  const r = composeReading(d);
  if (!r) throw new Error("no reading");
  return r;
};

describe("composeReading · paragraph", () => {
  it("writes the three upright templates in order Минало, Сега, Посока", () => {
    const r = read(up("glupakat"), up("zhrichkata"), up("imperatorat"));
    expect(r.text).toBe(
      "В миналото стои Глупакът: начало и доверие. Сега Жрицата показва интуиция и тишина. Посоката е Императорът: структура и опора.",
    );
    expect(r.sentences.map((s) => s.name)).toEqual(["Глупакът", "Жрицата", "Императорът"]);
  });
  it("writes the three reversed templates", () => {
    const r = read(rev("glupakat"), rev("zhrichkata"), rev("imperatorat"));
    expect(r.sentences[0]!.before + r.sentences[0]!.name + r.sentences[0]!.after).toBe(
      `В миналото стои Глупакът като обърната карта. ${card("glupakat").reversed}`,
    );
    expect(r.sentences[1]!.before + r.sentences[1]!.name + r.sentences[1]!.after).toBe(
      `Сега Жрицата е обърната карта. ${card("zhrichkata").reversed}`,
    );
    expect(r.sentences[2]!.before + r.sentences[2]!.name + r.sentences[2]!.after).toBe(
      `Посоката е Императорът като обърната карта. ${card("imperatorat").reversed}`,
    );
  });
  it.each(
    TAROT.flatMap(
      (c) =>
        [
          ["Минало", c.slug, false],
          ["Минало", c.slug, true],
          ["Посока", c.slug, false],
          ["Посока", c.slug, true],
        ] as const,
    ),
  )("reads well for %s · %s · reversed=%s", (position, slug, reversed) => {
    const filler = TAROT.filter((c) => c.slug !== slug)
      .slice(0, 2)
      .map((c) => up(c.slug));
    const drawn =
      position === "Минало" ? [{ slug, reversed }, ...filler] : [...filler, { slug, reversed }];
    const s = read(...drawn).sentences[position === "Минало" ? 0 : 2]!;
    const text = s.before + s.name + s.after;
    for (const c of TAROT) expect(text).not.toContain(`от ${c.name}`);
    expect(text).not.toContain("обърнатата ");
    expect(text[0]).toBe(text[0]!.toUpperCase());
    expect(text[0]).not.toBe(text[0]!.toLowerCase());
    // R is quoted verbatim; four cards end their reversed text with a question.
    expect(text).toMatch(reversed ? /[.?]$/ : /\.$/);
  });
  it("lowercases keywords", () => {
    expect(read(up("obesenyat"), up("glupakat"), up("silata")).text).toContain(
      "пауза и нова гледна точка",
    );
  });
});

describe("composeReading · Стихии", () => {
  it("three of one element", () => {
    expect(read(up("imperatorat"), up("silata"), up("kulata")).elements).toEqual({
      title: "Огън",
      text: "Всички три карти са от стихията Огън: темата е действие, воля и желание.",
    });
  });
  it("two of one element, title in the order Огън, Вода, Въздух, Земя", () => {
    expect(read(up("glupakat"), up("zhrichkata"), up("lunata")).elements).toEqual({
      title: "Вода · Въздух",
      text: "Две от картите са от Вода: темата са чувства и интуиция.",
    });
    expect(read(up("svetat"), up("glupakat"), up("imperatricata")).elements.text).toBe(
      "Две от картите са от Земя: темата са конкретни неща: работа, тяло, пари, дом.",
    );
  });
  it.each([
    [
      "Огън",
      ["zhrichkata", "glupakat", "svetat"],
      "Вода · Въздух · Земя",
      "Няма Огън: картите са по-скоро за размисъл, отколкото за действие.",
    ],
    [
      "Вода",
      ["imperatorat", "glupakat", "svetat"],
      "Огън · Въздух · Земя",
      "Няма Вода: картите говорят повече за действие и мисъл, отколкото за чувства.",
    ],
    [
      "Въздух",
      ["imperatorat", "zhrichkata", "svetat"],
      "Огън · Вода · Земя",
      "Няма Въздух: повече усещане и действие, по-малко анализ.",
    ],
    [
      "Земя",
      ["imperatorat", "zhrichkata", "glupakat"],
      "Огън · Вода · Въздух",
      "Няма Земя: по-малко за практичното, повече за идеи и чувства.",
    ],
  ])("three different, missing %s", (_, slugs, title, text) => {
    expect(read(...slugs.map(up)).elements).toEqual({ title, text });
  });
});

describe("composeReading · Обърнати", () => {
  it("0 reversed", () => {
    expect(read(up("glupakat"), up("zhrichkata"), up("svetat")).reversed).toMatchObject({
      count: 0,
      title: "0 от 3",
      text: "Няма обърнати карти: всички са в основното си значение.",
    });
  });
  it("1 reversed names its position", () => {
    expect(read(up("glupakat"), rev("zhrichkata"), up("svetat")).reversed).toMatchObject({
      title: "1 от 3",
      text: "Обърната е картата „Сега“. Там е мястото, което иска най-много внимание.",
    });
  });
  it("2 reversed names both positions", () => {
    expect(read(rev("glupakat"), up("zhrichkata"), rev("svetat")).reversed).toMatchObject({
      title: "2 от 3",
      text: "Обърнати са две карти (Минало и Посока): има повече напрежение, отколкото покой.",
    });
  });
  it("3 reversed", () => {
    expect(read(rev("glupakat"), rev("zhrichkata"), rev("svetat")).reversed).toMatchObject({
      title: "3 от 3",
      text: "Всички карти са обърнати: време е да забавиш и да прегледаш нещата, преди да действаш.",
    });
  });
});

describe("composeReading · crystal and question", () => {
  it("takes the crystal and the question from the Посока card", () => {
    const r = read(up("glupakat"), up("zhrichkata"), up("svetat"));
    expect(r.crystal).toEqual({
      slug: "malahit",
      name: "Малахит",
      text: "Подходящ спътник за посоката на това гледане.",
    });
    expect(r.question).toBe(TAROT.find((c) => c.slug === "svetat")!.question);
  });
  it("every card's crystal exists, so the block is never empty in the deck as it stands", () => {
    for (const c of TAROT)
      expect(read(up("glupakat"), up("zhrichkata"), up(c.slug)).crystal).not.toBeNull();
  });
  it("is deterministic and refuses incomplete or unknown readings", () => {
    const d = [rev("lunata"), up("kulata"), rev("svetat")];
    expect(composeReading(d)).toEqual(composeReading(d.map((x) => ({ ...x }))));
    expect(composeReading(d.slice(0, 2))).toBeNull();
    expect(composeReading([up("glupakat"), up("nyama"), up("svetat")])).toBeNull();
  });
});

describe("draw", () => {
  it("draws distinct cards from the deck", () => {
    for (let i = 0; i < 20; i++) {
      const d = draw(3);
      expect(new Set(d.map((x) => x.slug)).size).toBe(3);
      for (const x of d) expect(TAROT.some((c) => c.slug === x.slug)).toBe(true);
    }
  });
});
