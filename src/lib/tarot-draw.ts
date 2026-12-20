import { TAROT } from "@/data/tarot";

export type Drawn = { slug: string; reversed: boolean };

/** Draws n different cards from the deck; each one is reversed with probability 0.25. */
export function draw(n: number): Drawn[] {
  const deck = [...TAROT].sort(() => Math.random() - 0.5);
  return deck.slice(0, n).map((c) => ({ slug: c.slug, reversed: Math.random() < 0.25 }));
}
