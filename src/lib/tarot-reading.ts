import { ELEMENTS, tarotBySlug, type Element, type TarotCard } from "@/data/tarot";
import { crystalBySlug } from "@/data/crystals";
import type { Drawn } from "@/lib/tarot-draw";

/** Positions of the six-card reading on /gledane, in order: the outer row, then the inner row. */
export const SIX_POSITIONS = ["Минало", "Сега", "Посока", "Корен", "Скрито", "Нужда"] as const;
/** Positions of the three-card reading: the outer row alone. */
export const READING_POSITIONS = SIX_POSITIONS.slice(0, 3) as readonly ReadingPosition[];
export type ReadingPosition = (typeof SIX_POSITIONS)[number];
export type ReadingSize = 3 | 6;

/** Name under which the three-card reading is saved in the almanac. */
export const READING_SPREAD = "Гледане · три карти";
/** Name under which the six-card reading is saved in the almanac. */
export const SIX_READING_SPREAD = "Гледане · шест карти";

/** Line under each position on /gledane. */
export const POSITION_HINTS: Record<ReadingPosition, string> = {
  Минало: "Откъде идваш",
  Сега: "Къде си в момента",
  Посока: "Накъде върви нещото",
  Корен: "Какво стои зад миналото",
  Скрито: "Какво не се казва на глас",
  Нужда: "От какво имаш нужда",
};

/** Labels of the two rows of the six-card reading. */
export const ROW_LABELS = ["Отвън: какво се вижда", "Отвътре: какво е скрито"] as const;

export const positionsFor = (size: ReadingSize) => (size === 6 ? SIX_POSITIONS : READING_POSITIONS);
export const spreadFor = (size: ReadingSize) => (size === 6 ? SIX_READING_SPREAD : READING_SPREAD);

/** One sentence of the summary; `name` is the card name, shown in bold between `before` and `after`. */
export interface ReadingSentence {
  before: string;
  name: string;
  after: string;
}

/** A paragraph of the summary; six-card readings label theirs „Отвън.“ and „Отвътре.“. */
export interface ReadingParagraph {
  label: string | null;
  sentences: ReadingSentence[];
}

export interface ReadingMeaning {
  size: ReadingSize;
  sentences: ReadingSentence[];
  paragraphs: ReadingParagraph[];
  /** The summary as plain text, sentences joined with a space. */
  text: string;
  /** Caption of the elements block: „Стихии“ for three cards, „Отвън и отвътре“ for six. */
  elementsLabel: string;
  elements: { title: string; text: string };
  reversed: { count: number; title: string; text: string };
  crystal: { slug: string; name: string; text: string } | null;
  question: string;
}

const ELEMENT_THEME: Record<Element, string> = {
  Огън: "темата е действие, воля и желание",
  Вода: "темата са чувства и интуиция",
  Въздух: "темата са мисли, думи и решения",
  Земя: "темата са конкретни неща: работа, тяло, пари, дом",
};

const ELEMENT_MISSING: Record<Element, string> = {
  Огън: "Няма Огън: картите са по-скоро за размисъл, отколкото за действие.",
  Вода: "Няма Вода: картите говорят повече за действие и мисъл, отколкото за чувства.",
  Въздух: "Няма Въздух: повече усещане и действие, по-малко анализ.",
  Земя: "Няма Земя: по-малко за практичното, повече за идеи и чувства.",
};

const INNER: Record<Element, string> = {
  Огън: "има повече воля и желание, отколкото се вижда",
  Вода: "има повече чувства, отколкото се вижда",
  Въздух: "има повече мисли и решения, отколкото се казват",
  Земя: "има повече конкретна тежест и грижа, отколкото се вижда",
};

/** Opening words of the sentence for each inner position. */
const INNER_OPENING: Partial<Record<ReadingPosition, string>> = {
  Корен: "Коренът е ",
  Скрито: "Скритото е ",
  Нужда: "Нуждата е ",
};

function sentence(position: ReadingPosition, card: TarotCard, reversed: boolean): ReadingSentence {
  const [k1 = "", k2 = ""] = card.keywords.map((k) => k.toLowerCase());
  const name = card.name;
  const R = card.reversed;
  const inner = INNER_OPENING[position];
  if (inner)
    return reversed
      ? { before: inner, name, after: ` като обърната карта. ${R}` }
      : { before: inner, name, after: `: ${k1} и ${k2}.` };
  if (position === "Минало")
    return reversed
      ? { before: "В миналото стои ", name, after: ` като обърната карта. ${R}` }
      : { before: "В миналото стои ", name, after: `: ${k1} и ${k2}.` };
  if (position === "Сега")
    return reversed
      ? { before: "Сега ", name, after: ` е обърната карта. ${R}` }
      : { before: "Сега ", name, after: ` показва ${k1} и ${k2}.` };
  return reversed
    ? { before: "Посоката е ", name, after: ` като обърната карта. ${R}` }
    : { before: "Посоката е ", name, after: `: ${k1} и ${k2}.` };
}

function elementsBlock(cards: TarotCard[]) {
  const present = ELEMENTS.filter((e) => cards.some((c) => c.element === e));
  const title = present.join(" · ");
  if (present.length === 1) {
    const e = present[0]!;
    return { title, text: `Всички три карти са от стихията ${e}: ${ELEMENT_THEME[e]}.` };
  }
  if (present.length === 2) {
    const e = present.find((x) => cards.filter((c) => c.element === x).length === 2)!;
    return { title, text: `Две от картите са от ${e}: ${ELEMENT_THEME[e]}.` };
  }
  const missing = ELEMENTS.find((e) => !present.includes(e))!;
  return { title, text: ELEMENT_MISSING[missing] };
}

/** The element met at least twice in a row of three cards, if any. */
function prevailing(row: TarotCard[]): Element | null {
  return ELEMENTS.find((e) => row.filter((c) => c.element === e).length >= 2) ?? null;
}

function outerInnerBlock(cards: TarotCard[]) {
  const outer = prevailing(cards.slice(0, 3));
  const inner = prevailing(cards.slice(3, 6));
  const title = `${outer ?? "Смесени"} · ${inner ?? "Смесени"}`;
  if (outer && inner && outer === inner)
    return {
      title,
      text: `И отвън, и отвътре преобладава ${outer}: това, което показваш, и това, което носиш, са в съгласие.`,
    };
  if (outer && inner)
    return {
      title,
      text: `Отвън преобладава ${outer}, а отвътре ${inner}: това, което се вижда, не е цялата история.`,
    };
  if (inner)
    return {
      title,
      text: `Отвън стихиите са смесени, а отвътре преобладава ${inner}: под повърхността ${INNER[inner]}.`,
    };
  if (outer)
    return {
      title,
      text: `Отвън преобладава ${outer}, а отвътре стихиите са смесени: видимото е по-ясно очертано от това, което е вътре.`,
    };
  return {
    title,
    text: "И отвън, и отвътре стихиите са смесени: картите са разнородни и няма една водеща тема.",
  };
}

/** „А“, „А и Б“, „А, Б и В“. */
function listOf(items: readonly string[]) {
  return items.length < 2 ? (items[0] ?? "") : `${items.slice(0, -1).join(", ")} и ${items.at(-1)}`;
}

function reversedBlock(drawn: Drawn[], positionNames: readonly ReadingPosition[]) {
  const positions = positionNames.filter((_, i) => drawn[i]?.reversed);
  const count = positions.length;
  const total = positionNames.length;
  const title = `${count} от ${total}`;
  if (count === 0)
    return { count, title, text: "Няма обърнати карти: всички са в основното си значение." };
  if (count === 1)
    return {
      count,
      title,
      text: `Обърната е картата „${positions[0]}“. Там е мястото, което иска най-много внимание.`,
    };
  if (count === 2)
    return {
      count,
      title,
      text: `Обърнати са две карти (${positions[0]} и ${positions[1]}): има повече напрежение, отколкото покой.`,
    };
  if (count < total)
    return {
      count,
      title,
      text: `Обърнати са ${count} карти (${listOf(positions)}): гледането е напрегнато, затова не бързай с изводите.`,
    };
  return {
    count,
    title,
    text: "Всички карти са обърнати: време е да забавиш и да прегледаш нещата, преди да действаш.",
  };
}

/**
 * Builds the meaning of a reading of three cards (Минало, Сега, Посока) or six
 * (those three, then Корен, Скрито, Нужда) from the card data alone.
 * Pure and deterministic: the same cards in the same positions give the same text.
 * Returns null unless exactly three or six known cards are given.
 */
export function composeReading(drawn: Drawn[]): ReadingMeaning | null {
  if (drawn.length !== 3 && drawn.length !== 6) return null;
  const size: ReadingSize = drawn.length;
  const positions = positionsFor(size);
  const cards = drawn.map((d) => tarotBySlug(d.slug));
  if (cards.some((c) => !c)) return null;
  const known = cards as TarotCard[];

  const sentences = positions.map((p, i) => sentence(p, known[i]!, drawn[i]!.reversed));
  const paragraphs: ReadingParagraph[] =
    size === 6
      ? [
          { label: "Отвън.", sentences: sentences.slice(0, 3) },
          { label: "Отвътре.", sentences: sentences.slice(3) },
        ]
      : [{ label: null, sentences }];
  const direction = known[2]!;
  const stone = crystalBySlug(direction.crystal);

  return {
    size,
    sentences,
    paragraphs,
    text: sentences.map((s) => s.before + s.name + s.after).join(" "),
    elementsLabel: size === 6 ? "Отвън и отвътре" : "Стихии",
    elements: size === 6 ? outerInnerBlock(known) : elementsBlock(known),
    reversed: reversedBlock(drawn, positions),
    crystal: stone
      ? {
          slug: stone.slug,
          name: stone.name,
          text: "Подходящ спътник за посоката на това гледане.",
        }
      : null,
    question: direction.question,
  };
}
