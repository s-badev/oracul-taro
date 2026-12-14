import { ASPECT_READINGS, SIGN_READINGS } from "@/data/astro-readings";
import type { Chart, PlanetId } from "@/lib/astro";
import { ASPECT_NAMES, POINT_NAMES, SIGN_NAMES, inName, pointOf, withName } from "@/lib/astro-view";

/** Points that can be picked on the wheel. */
export type PickId = PlanetId | "ASC";
export type SignPointId = keyof typeof SIGN_READINGS;

export const isSignPoint = (id: PickId): id is SignPointId => id in SIGN_READINGS;

/** The sign of a point, or null when only the birth time could tell it. */
function certainSign(chart: Chart, id: SignPointId) {
  if (id === "ASC") return chart.asc?.sign ?? null;
  const { sign, signChange } = pointOf(chart, id)!;
  return signChange ? null : sign;
}

export function signReading(chart: Chart, id: SignPointId) {
  const sign = certainSign(chart, id);
  return sign === null ? null : SIGN_READINGS[id][sign]!;
}

export const firstSentence = (text: string) => /^.*?[.!?](?=\s|$)/.exec(text)?.[0] ?? text;

export interface Theme {
  title: string;
  from: PickId[];
  text: string;
  question?: string;
}

/** The Sun, the Moon and the ascendant, then the aspects that have a text, tightest first. */
export function themesOf(chart: Chart): Theme[] {
  const signs = (["Sun", "Moon", "ASC"] as const).flatMap((id): Theme[] => {
    const sign = certainSign(chart, id);
    if (sign === null) return [];
    const title = `${POINT_NAMES[id]} ${inName(SIGN_NAMES[sign]!)}`;
    return [{ title, from: [id], text: SIGN_READINGS[id][sign]! }];
  });
  const aspects = chart.aspects.flatMap((aspect): Theme[] => {
    const reading = ASPECT_READINGS.find(
      ({ a, b, type }) =>
        type === aspect.type &&
        ((a === aspect.a && b === aspect.b) || (a === aspect.b && b === aspect.a)),
    );
    if (!reading) return [];
    const { a, b, type, text } = reading;
    const title = `${POINT_NAMES[a]} ${inName(ASPECT_NAMES[type])} ${withName(POINT_NAMES[b])}`;
    return [{ title, from: [a, b], text }];
  });
  return [...signs, ...aspects];
}

const COUNTS = "Две Три Четири Пет Шест Седем Осем Девет Десет Единайсет".split(" ");

export function themesTitle(count: number) {
  if (count === 0) return "Водещи теми";
  return count === 1 ? "Една водеща тема" : `${COUNTS[count - 2]} водещи теми`;
}
