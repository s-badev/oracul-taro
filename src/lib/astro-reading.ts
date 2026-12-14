import { ASPECT_READINGS, SIGN_READINGS } from "@/data/astro-readings";
import type { Chart, PlanetId } from "@/lib/astro";
import type { TarotCard } from "@/data/tarot";
import {
  ASPECT_NAMES,
  POINT_NAMES,
  SIGN_NAMES,
  cardOfSign,
  inName,
  pointOf,
  withName,
} from "@/lib/astro-view";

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

/** The text of a point, or null when there is none for it or its sign is not certain. */
export const pointReading = (chart: Chart, id: PickId) =>
  isSignPoint(id) ? signReading(chart, id) : null;

export interface Link {
  title: string;
  from: PlanetId[];
  text: string;
}

/** The tightest aspects that have a text, three at most; the chart lists them by orb already. */
export function linksOf(chart: Chart): Link[] {
  return chart.aspects
    .flatMap((aspect): Link[] => {
      const reading = ASPECT_READINGS.find(
        ({ a, b, type }) =>
          type === aspect.type &&
          ((a === aspect.a && b === aspect.b) || (a === aspect.b && b === aspect.a)),
      );
      if (!reading) return [];
      const { a, b, type, text } = reading;
      const title = `${POINT_NAMES[a]} ${inName(ASPECT_NAMES[type])} ${withName(POINT_NAMES[b])}`;
      return [{ title, from: [a, b], text }];
    })
    .slice(0, 3);
}

export const DEATH_NOTE = "Означава промяна и край на един етап, не буквална смърт.";

export interface Arcanum {
  card: TarotCard;
  /** Every point that leads to this card. */
  from: string[];
}

/** The cards of the Sun, the Moon and the ascendant; points in one sign share their card. */
export function arcanaOf(chart: Chart): Arcanum[] {
  const arcana: Arcanum[] = [];
  const add = (sign: number, from: string) => {
    const card = cardOfSign(sign);
    const known = arcana.find((arcanum) => arcanum.card === card);
    if (known) known.from.push(from);
    else arcana.push({ card, from: [from] });
  };
  for (const id of ["Sun", "Moon"] as const) {
    const { sign, signChange } = pointOf(chart, id)!;
    (signChange ?? [sign]).forEach((value, i) => {
      const part = signChange ? (i === 0 ? ", в началото на деня" : ", в края на деня") : "";
      add(value, `${POINT_NAMES[id]} ${inName(SIGN_NAMES[value]!)}${part}`);
    });
  }
  if (chart.asc) add(chart.asc.sign, `${POINT_NAMES.ASC} ${inName(SIGN_NAMES[chart.asc.sign]!)}`);
  return arcana;
}
