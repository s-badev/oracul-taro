import { BODY_IDS, type BodyId } from "./sky";
import type { Chart } from "./types";

export interface Balance {
  /** The bodies standing in each sign, Aries first. */
  signs: BodyId[][];
  /** Fire, earth, air, water. */
  elements: number[];
  /** Cardinal, fixed, mutable. */
  qualities: number[];
  counted: number;
  /** Without an hour: bodies that change sign that day, so they belong to neither. */
  skipped: BodyId[];
  /** Elements that hold nothing and that no skipped body could fill either. */
  empty: number[];
}

/** How the ten bodies spread over the elements and qualities. */
export function balanceOf(chart: Chart): Balance {
  const signs: BodyId[][] = Array.from({ length: 12 }, () => []);
  const skipped: BodyId[] = [];
  const possible = new Set<number>();
  for (const id of BODY_IDS) {
    const point = chart.points.find((p) => p.id === id)!;
    if (point.signChange) {
      skipped.push(id);
      for (const sign of point.signChange) possible.add(sign % 4);
    } else {
      signs[point.sign]!.push(id);
    }
  }
  const count = (belongs: (sign: number) => boolean) =>
    signs.reduce((sum, here, sign) => sum + (belongs(sign) ? here.length : 0), 0);
  const elements = [0, 1, 2, 3].map((element) => count((sign) => sign % 4 === element));
  return {
    signs,
    elements,
    qualities: [0, 1, 2].map((quality) => count((sign) => sign % 3 === quality)),
    counted: BODY_IDS.length - skipped.length,
    skipped,
    empty: [0, 1, 2, 3].filter((element) => elements[element] === 0 && !possible.has(element)),
  };
}
