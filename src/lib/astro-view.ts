import { CONSTELLATION_NAMES } from "@/data/astro-constellations";
import { TAROT, type TarotCard } from "@/data/tarot";
import {
  computeChart,
  constellation,
  constellationsOfDay,
  BODY_IDS,
  degreeInSign,
  horizontal,
  type AspectType,
  type Chart,
  type ChartInput,
  type BodyId,
  type ChartPoint,
  type MoonMonth,
  type OrbitId,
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

export const ELEMENT_NAMES = ["Огън", "Земя", "Въздух", "Вода"] as const;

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

export const ORBIT_NAMES: Record<OrbitId, string> = { ...POINT_NAMES, Earth: "Земя" };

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

/** An hour while it is typed: phones open a keyboard of digits only, so the colon comes by itself. */
export function typedTime(previous: string, next: string) {
  if (next.length <= previous.length) return next;
  const value = next.replace(/^(\d{1,2}:?)[.,]/, "$1:").replace(/:{2,}/g, ":");
  if (!/^\d{2,4}$/.test(value)) return value;
  const hours = Number(value.slice(0, 2)) <= 23 ? 2 : 1;
  return `${value.slice(0, hours)}:${value.slice(hours)}`;
}

/** A date while it is typed, with its dots put in; deleting never brings them back. */
export function typedDate(previous: string, next: string) {
  if (next.length <= previous.length) return next;
  const value = next.replace(/[,/]/g, ".").replace(/\.{2,}/g, ".");
  const whole = /^(\d{2})(\d{2})(\d{4})$/.exec(value);
  if (whole) return `${whole[1]}.${whole[2]}.${whole[3]}`;
  if (/^\d{2}$/.test(value) || /^\d{1,2}\.\d{2}$/.test(value)) return `${value}.`;
  return value.replace(/^(\d{2})(\d)$/, "$1.$2").replace(/^(\d{1,2}\.\d{2})(\d{1,4})$/, "$1.$2");
}

export const writeDate = (iso: string) => iso.split("-").reverse().join(".");

/** „15 март 1990“. */
export const longDate = (date: string) =>
  new Intl.DateTimeFormat("bg-BG", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  })
    .format(new Date(`${date}T12:00:00Z`))
    .replace(/\s*г\.?$/, "");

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

/** „а, б и в“, with „и“ or „или“ before the last one. */
export const listNames = (names: string[], last: "и" | "или") =>
  names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} ${last} ${names.at(-1)}`;

/** The local clock at the instant the chart was computed for; without an hour this is noon. */
export const localClock = (chart: Chart) =>
  new Date(Date.parse(chart.utc) + chart.offsetSeconds * 1000).toISOString().slice(11, 16);

export interface SkyRow {
  id: BodyId;
  signs: string;
  /** Bulgarian names; more than one when the hour is unknown and the body crosses a border. */
  constellations: string;
  /** Place over the horizon, or null without an hour. */
  seen: { alt: number; az: number } | null;
}

/** The ten bodies against the real sky of the birth place. */
export function skyRows({ input, chart }: AppliedChart): SkyRow[] {
  const utc = Date.parse(chart.utc);
  const { lat, lon } = input;
  return BODY_IDS.map((id) => {
    const codes = chart.timeKnown
      ? [constellation(id, utc, lat, lon)]
      : constellationsOfDay(id, input);
    return {
      id,
      signs: signNames(pointOf(chart, id)!),
      constellations: listNames(
        codes.map((code) => CONSTELLATION_NAMES[code]!),
        "или",
      ),
      seen: chart.timeKnown ? horizontal(id, utc, lat, lon) : null,
    };
  });
}

const DIRECTIONS = [
  "север",
  "североизток",
  "изток",
  "югоизток",
  "юг",
  "югозапад",
  "запад",
  "северозапад",
];

export function heightText({ alt, az }: { alt: number; az: number }) {
  if (alt <= 0) return "Под хоризонта по това време.";
  const height = alt < 1 ? "по-малко от 1°" : `${Math.round(alt)}°`;
  return `Над хоризонта: ${height} високо, на ${DIRECTIONS[Math.round(az / 45) % 8]}.`;
}

/** How light it was, from the height of the Sun's centre. */
export const daylightText = (sunAlt: number) =>
  sunAlt > 0
    ? "Било е ден, затова звездите не са се виждали, но са били там."
    : sunAlt >= -6
      ? "Било е по здрач."
      : "Било е тъмно.";

const litPercent = (lit: number) => Math.round(lit * 100);

/** A disc that reads „0%“ is a new moon, even a few degrees away from the exact instant. */
export function phaseName({ phase, lit }: Pick<MoonMonth, "phase" | "lit">) {
  if (phase < 6 || phase > 354 || litPercent(lit) === 0) return "Новолуние";
  if (phase < 84) return "Растящ сърп";
  if (phase < 96) return "Първа четвърт";
  if (phase < 174) return "Растяща изпъкнала луна";
  if (phase < 186) return "Пълнолуние";
  if (phase < 264) return "Намаляваща изпъкнала луна";
  return phase < 276 ? "Последна четвърт" : "Намаляващ сърп";
}

function days(count: number) {
  const whole = Math.round(count);
  return whole === 0 ? "По-малко от ден" : whole === 1 ? "1 ден" : `${whole} дни`;
}

/** The lit share and the distance in days to the new and the full moon. */
export function moonText(month: MoonMonth) {
  const { phase, lit, age, quarters } = month;
  const full = quarters[2]!.day;
  const next = quarters[4]!.day;
  // Once the last thin crescent is gone, the coming new moon says more than the previous one.
  const fromNew =
    phase > 180 && phaseName(month) === "Новолуние"
      ? `${days(next - age)} преди новолуние`
      : `${days(age)} след новолуние`;
  const fromFull = `${days(Math.abs(age - full))} ${age < full ? "преди" : "след"} пълнолуние`;
  return `Осветена на ${litPercent(lit)}%. ${fromNew} и ${fromFull.replace("По", "по")}.`;
}

/** „15.03“ of an instant, by the clock of a time zone. */
export const dayAndMonth = (utc: number, timeZone: string) =>
  new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "2-digit", timeZone })
    .format(utc)
    .replace("/", ".");
