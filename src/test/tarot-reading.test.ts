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

// Six cards: Минало, Сега, Посока (outer row), then Корен, Скрито, Нужда (inner row).
const R = (slug: string) => card(slug).reversed;
const said = (s: { before: string; name: string; after: string }) => s.before + s.name + s.after;
const OUTER_MIXED = ["glupakat", "zhrichkata", "svetat"]; // Въздух, Вода, Земя
const INNER_MIXED = ["imperatorat", "lunata", "magyosnikat"]; // Огън, Вода, Въздух
const six = (...slugs: string[]) => read(...slugs.map(up));

describe("composeReading · six cards · paragraphs", () => {
  it("keeps the outer sentences and labels the two paragraphs", () => {
    const r = six("glupakat", "zhrichkata", "imperatorat", "svetat", "silata", "lunata");
    expect(r.size).toBe(6);
    expect(r.paragraphs.map((p) => p.label)).toEqual(["Отвън.", "Отвътре."]);
    expect(r.paragraphs[0]!.sentences.map(said).join(" ")).toBe(
      "В миналото стои Глупакът: начало и доверие. Сега Жрицата показва интуиция и тишина. Посоката е Императорът: структура и опора.",
    );
    expect(r.paragraphs[1]!.sentences.map(said)).toEqual([
      "Коренът е Светът: цялост и завършек.",
      "Скритото е Силата: смелост и търпение.",
      "Нуждата е Луната: сънища и несигурност.",
    ]);
  });
  it("writes the three reversed inner templates with the card's own reversed text", () => {
    const r = read(
      up("glupakat"),
      up("zhrichkata"),
      up("imperatorat"),
      rev("svetat"),
      rev("silata"),
      rev("lunata"),
    );
    expect(r.paragraphs[1]!.sentences.map(said)).toEqual([
      `Коренът е Светът като обърната карта. ${R("svetat")}`,
      `Скритото е Силата като обърната карта. ${R("silata")}`,
      `Нуждата е Луната като обърната карта. ${R("lunata")}`,
    ]);
  });
  it("has no labels with three cards", () => {
    expect(six(...OUTER_MIXED).paragraphs).toEqual([
      { label: null, sentences: six(...OUTER_MIXED).sentences },
    ]);
    expect(six(...OUTER_MIXED).elementsLabel).toBe("Стихии");
  });
  it.each(
    TAROT.flatMap((c) =>
      (["Корен", "Скрито", "Нужда"] as const).flatMap(
        (position) =>
          [
            [position, c.slug, false],
            [position, c.slug, true],
          ] as const,
      ),
    ),
  )("reads well for %s · %s · reversed=%s", (position, slug, reversed) => {
    const index = { Корен: 3, Скрито: 4, Нужда: 5 }[position];
    const filler = TAROT.filter((c) => c.slug !== slug)
      .slice(0, 5)
      .map((c) => up(c.slug));
    const drawn = [...filler.slice(0, index), { slug, reversed }, ...filler.slice(index)];
    const text = said(read(...drawn).sentences[index]!);
    for (const c of TAROT) expect(text).not.toContain(`от ${c.name}`);
    expect(text).not.toContain("обърнатата ");
    expect(text[0]).not.toBe(text[0]!.toLowerCase());
    expect(text).toMatch(/[.?!]$/);
  });
});

describe("composeReading · six cards · Отвън и отвътре", () => {
  it.each([
    [
      "same element in both rows",
      ["imperatorat", "silata", "glupakat"],
      ["kulata", "slanceto", "lunata"],
      "Огън · Огън",
      "И отвън, и отвътре преобладава Огън: това, което показваш, и това, което носиш, са в съгласие.",
    ],
    [
      "different elements",
      ["imperatorat", "silata", "glupakat"],
      ["zhrichkata", "lunata", "svetat"],
      "Огън · Вода",
      "Отвън преобладава Огън, а отвътре Вода: това, което се вижда, не е цялата история.",
    ],
    [
      "only the inner row",
      OUTER_MIXED,
      ["imperatricata", "jerofant", "lunata"],
      "Смесени · Земя",
      "Отвън стихиите са смесени, а отвътре преобладава Земя: под повърхността има повече конкретна тежест и грижа, отколкото се вижда.",
    ],
    [
      "only the outer row",
      ["zhrichkata", "lunata", "glupakat"],
      INNER_MIXED,
      "Вода · Смесени",
      "Отвън преобладава Вода, а отвътре стихиите са смесени: видимото е по-ясно очертано от това, което е вътре.",
    ],
    [
      "neither row",
      OUTER_MIXED,
      INNER_MIXED,
      "Смесени · Смесени",
      "И отвън, и отвътре стихиите са смесени: картите са разнородни и няма една водеща тема.",
    ],
  ])("%s", (_, outer, inner, title, text) => {
    const r = six(...outer, ...inner);
    expect(r.elementsLabel).toBe("Отвън и отвътре");
    expect(r.elements).toEqual({ title, text });
  });
  it.each([
    [
      "Огън",
      ["glupakat", "zhrichkata", "svetat"],
      ["imperatorat", "silata", "lunata"],
      "има повече воля и желание, отколкото се вижда",
    ],
    [
      "Вода",
      ["imperatorat", "glupakat", "svetat"],
      ["zhrichkata", "lunata", "silata"],
      "има повече чувства, отколкото се вижда",
    ],
    [
      "Въздух",
      ["imperatorat", "zhrichkata", "svetat"],
      ["glupakat", "magyosnikat", "silata"],
      "има повече мисли и решения, отколкото се казват",
    ],
  ])("names what lies under the surface for %s", (e, outer, inner, words) => {
    expect(six(...outer, ...inner).elements.text).toBe(
      `Отвън стихиите са смесени, а отвътре преобладава ${e}: под повърхността ${words}.`,
    );
  });
});

describe("composeReading · six cards · Обърнати", () => {
  const SLUGS = ["glupakat", "zhrichkata", "imperatorat", "svetat", "silata", "lunata"];
  const withReversed = (...indices: number[]) =>
    read(...SLUGS.map((slug, i) => ({ slug, reversed: indices.includes(i) }))).reversed;
  it.each([
    [[], "0 от 6", "Няма обърнати карти: всички са в основното си значение."],
    [[4], "1 от 6", "Обърната е картата „Скрито“. Там е мястото, което иска най-много внимание."],
    [
      [0, 5],
      "2 от 6",
      "Обърнати са две карти (Минало и Нужда): има повече напрежение, отколкото покой.",
    ],
    [
      [1, 3, 5],
      "3 от 6",
      "Обърнати са 3 карти (Сега, Корен и Нужда): гледането е напрегнато, затова не бързай с изводите.",
    ],
    [
      [0, 1, 2, 3],
      "4 от 6",
      "Обърнати са 4 карти (Минало, Сега, Посока и Корен): гледането е напрегнато, затова не бързай с изводите.",
    ],
    [
      [0, 1, 2, 3, 4],
      "5 от 6",
      "Обърнати са 5 карти (Минало, Сега, Посока, Корен и Скрито): гледането е напрегнато, затова не бързай с изводите.",
    ],
    [
      [0, 1, 2, 3, 4, 5],
      "6 от 6",
      "Всички карти са обърнати: време е да забавиш и да прегледаш нещата, преди да действаш.",
    ],
  ])("%j reversed", (indices, title, text) => {
    expect(withReversed(...indices)).toMatchObject({ count: indices.length, title, text });
  });
});

describe("composeReading · six cards · crystal, question and determinism", () => {
  it("takes the crystal and the question from the Посока card", () => {
    const r = six("glupakat", "zhrichkata", "svetat", "imperatorat", "silata", "lunata");
    expect(r.crystal?.name).toBe("Малахит");
    expect(r.question).toBe(card("svetat").question);
  });
  it("is deterministic and refuses other sizes", () => {
    const d = [
      rev("lunata"),
      up("kulata"),
      rev("svetat"),
      up("glupakat"),
      rev("silata"),
      up("jerofant"),
    ];
    expect(composeReading(d)).toEqual(composeReading(d.map((x) => ({ ...x }))));
    expect(composeReading(d.slice(0, 5))).toBeNull();
    expect(composeReading(d.slice(0, 4))).toBeNull();
  });
  it("draws six distinct cards", () => {
    for (let i = 0; i < 20; i++) expect(new Set(draw(6).map((x) => x.slug)).size).toBe(6);
  });
});

// Seven cards, the horseshoe: Минало, Сега, Скрито влияние, Ти, Околните, Съвет, Резултат.
const SEVEN = ["glupakat", "zhrichkata", "imperatorat", "svetat", "silata", "lunata", "kulata"];
const seven = (...reversedAt: number[]) =>
  read(...SEVEN.map((slug, i) => ({ slug, reversed: reversedAt.includes(i) })));

describe("composeReading · seven cards · paragraphs", () => {
  it("returns the seven positions and two unlabelled paragraphs, 1–3 and 4–7", () => {
    const r = seven();
    expect(r.size).toBe(7);
    expect(r.positions).toEqual([
      "Минало",
      "Сега",
      "Скрито влияние",
      "Ти",
      "Околните",
      "Съвет",
      "Резултат",
    ]);
    expect(r.paragraphs.map((p) => p.label)).toEqual([null, null]);
    expect(r.paragraphs[0]!.sentences.map(said)).toEqual([
      "В миналото стои Глупакът: начало и доверие.",
      "Сега Жрицата показва интуиция и тишина.",
      "Скритото влияние е Императорът: структура и опора.",
    ]);
    expect(r.paragraphs[1]!.sentences.map(said)).toEqual([
      "Ти си Светът: цялост и завършек.",
      "Околните са Силата: смелост и търпение.",
      "Съветът е Луната: сънища и несигурност.",
      "Резултатът е Кулата: прозрение и разчистване.",
    ]);
  });
  it("writes the reversed templates with the card's own reversed text", () => {
    const r = seven(0, 1, 2, 3, 4, 5, 6);
    expect(r.sentences.map(said)).toEqual([
      `В миналото стои Глупакът като обърната карта. ${R("glupakat")}`,
      `Сега Жрицата е обърната карта. ${R("zhrichkata")}`,
      `Скритото влияние е Императорът като обърната карта. ${R("imperatorat")}`,
      `Ти си Светът като обърната карта. ${R("svetat")}`,
      `Околните са Силата като обърната карта. ${R("silata")}`,
      `Съветът е Луната като обърната карта. ${R("lunata")}`,
      `Резултатът е Кулата като обърната карта. ${R("kulata")}`,
    ]);
  });
  it.each(
    TAROT.flatMap((c) =>
      [2, 3, 4, 5, 6].flatMap(
        (index) =>
          [
            [index + 1, c.slug, false],
            [index + 1, c.slug, true],
          ] as const,
      ),
    ),
  )("reads well at position %s · %s · reversed=%s", (position, slug, reversed) => {
    const index = position - 1;
    const filler = TAROT.filter((c) => c.slug !== slug)
      .slice(0, 6)
      .map((c) => up(c.slug));
    const drawn = [...filler.slice(0, index), { slug, reversed }, ...filler.slice(index)];
    const text = said(read(...drawn).sentences[index]!);
    for (const c of TAROT) expect(text).not.toContain(`от ${c.name}`);
    expect(text).not.toContain("обърнатата ");
    expect(text[0]).not.toBe(text[0]!.toLowerCase());
    expect(text).toMatch(/[.?!]$/);
  });
});

describe("composeReading · seven cards · Съвет и резултат", () => {
  it.each([
    [
      [],
      "В съгласие",
      "Съветът и резултатът са прави карти: това, което ти се казва да направиш, води към това, което се получава.",
    ],
    [
      [5],
      "Съветът е в напрежение",
      "Съветът е обърната карта, а резултатът е в основното си значение: чуй съвета внимателно, защото пътят към този край минава през него.",
    ],
    [
      [6],
      "Резултатът е несигурен",
      "Съветът е в основното си значение, а резултатът е обърната карта: краят още не е решен и зависи от това какво ще направиш.",
    ],
    [
      [5, 6],
      "Напрежение",
      "И съветът, и резултатът са обърнати карти: сега е по-подходящо да спреш и да прегледаш нещата, отколкото да бързаш с решение.",
    ],
  ])("reversed at %j", (reversedAt, title, text) => {
    const r = seven(...reversedAt);
    expect(r.elementsLabel).toBe("Съвет и резултат");
    expect(r.elements).toEqual({ title, text });
  });
});

describe("composeReading · seven cards · Обърнати", () => {
  it.each([
    [[], "0 от 7", "Няма обърнати карти: всички са в основното си значение."],
    [[3], "1 от 7", "Обърната е картата „Ти“. Там е мястото, което иска най-много внимание."],
    [
      [2, 6],
      "2 от 7",
      "Обърнати са две карти (Скрито влияние и Резултат): има повече напрежение, отколкото покой.",
    ],
    [
      [0, 4, 5],
      "3 от 7",
      "Обърнати са 3 карти (Минало, Околните и Съвет): гледането е напрегнато, затова не бързай с изводите.",
    ],
    [
      [0, 1, 2, 3],
      "4 от 7",
      "Обърнати са 4 карти (Минало, Сега, Скрито влияние и Ти): гледането е напрегнато, затова не бързай с изводите.",
    ],
    [
      [0, 1, 2, 3, 4],
      "5 от 7",
      "Обърнати са 5 карти (Минало, Сега, Скрито влияние, Ти и Околните): гледането е напрегнато, затова не бързай с изводите.",
    ],
    [
      [1, 2, 3, 4, 5, 6],
      "6 от 7",
      "Обърнати са 6 карти (Сега, Скрито влияние, Ти, Околните, Съвет и Резултат): гледането е напрегнато, затова не бързай с изводите.",
    ],
    [
      [0, 1, 2, 3, 4, 5, 6],
      "7 от 7",
      "Всички карти са обърнати: време е да забавиш и да прегледаш нещата, преди да действаш.",
    ],
  ])("%j reversed", (reversedAt, title, text) => {
    expect(seven(...reversedAt).reversed).toMatchObject({ count: reversedAt.length, title, text });
  });
});

describe("composeReading · seven cards · crystal, question, sizes", () => {
  it("takes the crystal and the question from the seventh card, Резултат", () => {
    const r = seven();
    expect(r.crystal).toEqual({
      slug: card("kulata").crystal,
      name: "Хематит",
      text: "Подходящ спътник за посоката на това гледане.",
    });
    expect(r.question).toBe(card("kulata").question);
  });
  it("is deterministic and refuses four, five or eight cards", () => {
    const d = SEVEN.map((slug, i) => ({ slug, reversed: i % 3 === 0 }));
    expect(composeReading(d)).toEqual(composeReading(d.map((x) => ({ ...x }))));
    expect(composeReading(d.slice(0, 4))).toBeNull();
    expect(composeReading(d.slice(0, 5))).toBeNull();
    expect(composeReading([...d, up("magyosnikat")])).toBeNull();
  });
  it("draws seven distinct cards", () => {
    for (let i = 0; i < 20; i++) expect(new Set(draw(7).map((x) => x.slug)).size).toBe(7);
  });
});
