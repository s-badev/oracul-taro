import { ELEMENTS, tarotBySlug, type Element, type TarotCard } from "@/data/tarot";
import { crystalBySlug } from "@/data/crystals";
import type { Drawn } from "@/lib/tarot-draw";

/** Positions of the three-card reading on /gledane, in order. */
export const READING_POSITIONS = ["Минало", "Сега", "Посока"] as const;
/** Name under which the reading is saved in the almanac. */
export const READING_SPREAD = "Гледане · три карти";
export type ReadingPosition = (typeof READING_POSITIONS)[number];

/** One sentence of the summary; `name` is the card name, shown in bold between `before` and `after`. */
export interface ReadingSentence {
  before: string;
  name: string;
  after: string;
}

export interface ReadingMeaning {
  sentences: ReadingSentence[];
  /** The summary as plain text, sentences joined with a space. */
  text: string;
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

function sentence(position: ReadingPosition, card: TarotCard, reversed: boolean): ReadingSentence {
  const [k1 = "", k2 = ""] = card.keywords.map((k) => k.toLowerCase());
  const name = card.name;
  if (position === "Минало")
    return reversed
      ? {
          before: "Тръгваш от обърнатата ",
          name,
          after: `: ${k1} е минало трудно или е останало недовършено.`,
        }
      : { before: "Тръгваш от ", name, after: `: ${k1} и ${k2}.` };
  if (position === "Сега")
    return reversed
      ? { before: "Сега ", name, after: ` е обърната: ${k1} е затруднено или блокирано.` }
      : { before: "Сега ", name, after: ` показва ${k1} и ${k2}.` };
  return reversed
    ? {
        before: "Посоката е обърнатата ",
        name,
        after: `: ${k1} още не е готово, тръгни от малка крачка.`,
      }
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

function reversedBlock(drawn: Drawn[]) {
  const positions = READING_POSITIONS.filter((_, i) => drawn[i]?.reversed);
  const count = positions.length;
  const title = `${count} от 3`;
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
  return {
    count,
    title,
    text: "Всички карти са обърнати: време е да забавиш и да прегледаш нещата, преди да действаш.",
  };
}

/**
 * Builds the meaning of a three-card reading (Минало, Сега, Посока) from the card data alone.
 * Pure and deterministic: the same three cards in the same positions give the same text.
 * Returns null unless exactly three known cards are given.
 */
export function composeReading(drawn: Drawn[]): ReadingMeaning | null {
  if (drawn.length !== READING_POSITIONS.length) return null;
  const cards = drawn.map((d) => tarotBySlug(d.slug));
  if (cards.some((c) => !c)) return null;
  const known = cards as TarotCard[];

  const sentences = READING_POSITIONS.map((p, i) => sentence(p, known[i]!, drawn[i]!.reversed));
  const direction = known[2]!;
  const stone = crystalBySlug(direction.crystal);

  return {
    sentences,
    text: sentences.map((s) => s.before + s.name + s.after).join(" "),
    elements: elementsBlock(known),
    reversed: reversedBlock(drawn),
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
