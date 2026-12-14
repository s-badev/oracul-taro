import {
  INNER,
  OUTER,
  moonMonth,
  orbitsAt,
  type Balance,
  type Chart,
  type OrbitId,
} from "@/lib/astro";
import type { StarMap } from "@/lib/astro-stars";
import {
  ELEMENT_NAMES,
  POINT_NAMES,
  SIGN_NAMES,
  dayAndMonth,
  listNames,
  localClock,
  pointOf,
  writeDate,
  type AppliedChart,
  type SkyRow,
} from "@/lib/astro-view";
import { monthLine } from "./moon-shapes";
import { domeShapes } from "./sky-shapes";
import { solarShapes, type SolarView } from "./solar-shapes";

/** What the page and the printed atlas both draw and say about an applied chart. */

export function domeOf(
  { input, chart }: AppliedChart,
  rows: SkyRow[],
  stars: StarMap | null,
  small = false,
) {
  const bodies = rows.flatMap(({ id, seen }) => (seen ? [{ id, ...seen }] : []));
  const from = { utc: Date.parse(chart.utc), lat: input.lat, lon: input.lon };
  return domeShapes(from, bodies, stars, small);
}

export const domeLabel = ({ input, place }: AppliedChart) =>
  `Карта на небето над ${place.name} на ${writeDate(input.date)} в ${input.time} с планетите над хоризонта`;

export const monthOf = ({ chart }: AppliedChart) => moonMonth(Date.parse(chart.utc));

export function monthLineOf({ input, chart }: AppliedChart, small = false) {
  const month = moonMonth(Date.parse(chart.utc));
  const dates = month.quarters.map(({ utc }) => dayAndMonth(utc, input.timeZone));
  return monthLine(month, dates, writeDate(input.date).slice(0, 5), small);
}

/** Without an hour the phase and the planets belong to noon, and that has to be said. */
export const hourNote = ({ chart }: AppliedChart) =>
  chart.timeKnown ? "" : ` Часът е неизвестен, затова е смятано за ${localClock(chart)}.`;

export type SolarPlanet = Exclude<OrbitId, "Earth">;

export function solarOf(
  { chart }: AppliedChart,
  view: SolarView,
  picked: SolarPlanet | null,
  small = false,
) {
  const utc = Date.parse(chart.utc);
  const orbits = orbitsAt(utc, view === "inner" ? INNER : OUTER);
  const earth = orbitsAt(utc, ["Earth"])[0]!.at;
  const sight = picked && { id: picked, lon: pointOf(chart, picked)!.lon };
  return solarShapes(orbits, view, sight, earth, small);
}

export const solarLabel = ({ input }: AppliedChart) =>
  `Положение на планетите около Слънцето на ${writeDate(input.date)}`;

/** Which elements hold the most bodies and which hold none, as one or two sentences. */
export function balanceText({ elements, counted, empty }: Balance) {
  const most = Math.max(...elements);
  const names = (chosen: number[]) =>
    listNames(
      chosen.map((i) => ELEMENT_NAMES[i]!.toLowerCase()),
      "и",
    );
  const top = [0, 1, 2, 3].filter((i) => elements[i] === most);
  const first = `Най-много: ${names(top)} (${top.length > 1 ? "по " : ""}${most} от ${counted}).`;
  return empty.length ? `${first} Без нито една планета: ${names(empty)}.` : first;
}

/** Without an hour: who was left out, and why. */
export function skippedText(chart: Chart, { skipped }: Balance) {
  if (skipped.length === 0) return null;
  const names = skipped.map((id) => {
    const signs = pointOf(chart, id)!.signChange!.map((sign) => SIGN_NAMES[sign]!);
    return `${POINT_NAMES[id]} (${signs.join(" → ")})`;
  });
  return skipped.length === 1
    ? `Не се брои, защото сменя знака си през деня: ${names[0]}.`
    : `Не се броят, защото сменят знака си през деня: ${names.join(", ")}.`;
}
