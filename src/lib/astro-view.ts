import { EXAMPLE } from "@/data/astro-example";
import { TAROT, type TarotCard } from "@/data/tarot";
import {
  computeChart,
  degreeInSign,
  type AspectType,
  type Chart,
  type ChartInput,
  type ChartPoint,
  type PointId,
} from "@/lib/astro";
import type { Place } from "@/lib/astro-places";

export const SIGN_NAMES = [
  "Овен",
  "Телец",
  "Близнаци",
  "Рак",
  "Лъв",
  "Дева",
  "Везни",
  "Скорпион",
  "Стрелец",
  "Козирог",
  "Водолей",
  "Риби",
] as const;

export const POINT_NAMES: Record<PointId, string> = {
  Sun: "Слънце",
  Moon: "Луна",
  Mercury: "Меркурий",
  Venus: "Венера",
  Mars: "Марс",
  Jupiter: "Юпитер",
  Saturn: "Сатурн",
  Uranus: "Уран",
  Neptune: "Нептун",
  Pluto: "Плутон",
  Node: "Северен възел",
  ASC: "Асцендент",
  MC: "MC",
};

export const ASPECT_NAMES: Record<AspectType, string> = {
  conjunction: "съвпад",
  opposition: "опозиция",
  trine: "тригон",
  square: "квадратура",
  sextile: "секстил",
};

/** Whole minutes already completed, the way chart tables print them. */
export function formatDegree(lon: number) {
  const minutes = Math.floor(degreeInSign(lon) * 60);
  return `${Math.floor(minutes / 60)}°${String(minutes % 60).padStart(2, "0")}′`;
}

export const ordinalHouse = (house: number) =>
  `${house}${house === 1 ? "-ви" : house === 2 ? "-ри" : house === 7 || house === 8 ? "-ми" : "-ти"} дом`;

/** „в“ or „във“ before a name: във Водолей, във Варна. */
export const inName = (name: string) => `${/^[вф]/i.test(name) ? "във" : "в"} ${name}`;

/** „с“ or „със“ before a name: със Слънце, със Сатурн. */
export const withName = (name: string) => `${/^[сз]/i.test(name) ? "със" : "с"} ${name}`;

/** One sign, or both when the birth time is unknown and the point changes sign that day. */
export const signNames = (point: ChartPoint) =>
  (point.signChange ?? [point.sign]).map((sign) => SIGN_NAMES[sign]!).join(" или ");

export const cardOfSign = (sign: number): TarotCard =>
  TAROT.find((card) => card.astro === SIGN_NAMES[sign])!;

/** ДД.ММ.ГГГГ (or eight digits) to YYYY-MM-DD; null when the text has another shape. */
export function readDate(text: string) {
  const match =
    /^\s*(\d{1,2})\s*[./\-\s]\s*(\d{1,2})\s*[./\-\s]\s*(\d{4})\s*(?:г\.?)?\s*$/.exec(text) ??
    /^\s*(\d{2})(\d{2})(\d{4})\s*$/.exec(text);
  return match ? `${match[3]}-${match[2]!.padStart(2, "0")}-${match[1]!.padStart(2, "0")}` : null;
}

/** ЧЧ:ММ (also 14.30 or 1430) to HH:MM; null when it is not a clock time. */
export function readTime(text: string) {
  const match =
    /^\s*(\d{1,2})\s*[:.]\s*(\d{2})\s*(?:ч\.?)?\s*$/.exec(text) ??
    /^\s*(\d{2})(\d{2})\s*$/.exec(text);
  if (!match || Number(match[1]) > 23 || Number(match[2]) > 59) return null;
  return `${match[1]!.padStart(2, "0")}:${match[2]}`;
}

export const writeDate = (iso: string) => iso.split("-").reverse().join(".");

export function formatOffset(seconds: number) {
  const total = Math.abs(seconds);
  const parts = [Math.floor(total / 3600), Math.floor(total / 60) % 60, total % 60];
  const tail = parts[2] ? parts.slice(1) : parts[1] ? [parts[1]] : [];
  return `UTC${seconds < 0 ? "−" : "+"}${[parts[0], ...tail.map((x) => String(x).padStart(2, "0"))].join(":")}`;
}

export function formatZone(moment: { offsetSeconds: number; summerTime: boolean | null }) {
  const season =
    moment.summerTime === null ? "" : moment.summerTime ? ", лятно време" : ", зимно време";
  return formatOffset(moment.offsetSeconds) + season;
}

/** The chart the page opens with; also without its hour, but then its own texts do not apply. */
export function isExampleChart(input: ChartInput, place: Place) {
  return (
    input.date === EXAMPLE.date &&
    place.lat === EXAMPLE.place.lat &&
    place.lon === EXAMPLE.place.lon &&
    (input.time === null || (input.time === EXAMPLE.time && input.houseSystem === "placidus"))
  );
}

export const pointOf = (chart: Chart, id: PointId) => chart.points.find((p) => p.id === id);

export function lonOf(chart: Chart, id: PointId) {
  if (id === "ASC") return chart.asc!.lon;
  if (id === "MC") return chart.mc!.lon;
  return pointOf(chart, id)!.lon;
}

export interface AppliedChart {
  input: ChartInput;
  place: Place;
  chart: Chart;
}

export function chartFor(place: Place, rest: Omit<ChartInput, "lat" | "lon" | "timeZone">) {
  const { lat, lon, timeZone } = place;
  const input: ChartInput = { ...rest, lat, lon, timeZone };
  return { input, result: computeChart(input) };
}

export function exampleChart(): AppliedChart {
  const { date, time, place } = EXAMPLE;
  const { input, result } = chartFor(place, { date, time, houseSystem: "placidus" });
  if (!result.ok) throw new Error(`Example chart: ${result.error.code}`);
  return { input, place, chart: result.chart };
}
