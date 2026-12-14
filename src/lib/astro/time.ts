import type { FoldOption } from "./types";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** Supported years: standard time zones and the ephemeris are both dependable here. */
const MIN_YEAR = 1800;
const MAX_YEAR = 2199;

interface CalendarDate {
  year: number;
  month: number;
  day: number;
}

/** null = not in YYYY-MM-DD form; "invalid" = well formed, but no such supported day. */
export function parseDate(value: string): CalendarDate | "invalid" | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  const [year, month, day] = match.slice(1).map(Number) as [number, number, number];
  // Date.UTC rolls 31.02 over into March, so the parts have to survive the round trip.
  const check = new Date(Date.UTC(year, month - 1, day));
  const exists =
    check.getUTCFullYear() === year &&
    check.getUTCMonth() === month - 1 &&
    check.getUTCDate() === day;
  return exists && year >= MIN_YEAR && year <= MAX_YEAR ? { year, month, day } : "invalid";
}

/** Minutes after midnight, or null when the text is not a clock time. */
export function parseTime(value: string): number | null {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value);
  return match ? Number(match[1]) * 60 + Number(match[2]) : null;
}

const formatters = new Map<string, Intl.DateTimeFormat>();
function formatter(timeZone: string) {
  let format = formatters.get(timeZone);
  if (!format) {
    format = new Intl.DateTimeFormat("en-US", {
      timeZone,
      calendar: "gregory",
      numberingSystem: "latn",
      hourCycle: "h23",
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
      second: "numeric",
    });
    formatters.set(timeZone, format);
  }
  return format;
}

export function isTimeZone(timeZone: string) {
  if (!timeZone) return false;
  try {
    formatter(timeZone);
    return true;
  } catch {
    return false;
  }
}

/** The local clock reading at a UTC instant, encoded as if it were UTC milliseconds. */
function localClock(timeZone: string, utc: number) {
  const part: Record<string, number> = {};
  for (const { type, value } of formatter(timeZone).formatToParts(utc)) part[type] = Number(value);
  return Date.UTC(
    part["year"]!,
    part["month"]! - 1,
    part["day"]!,
    part["hour"]!,
    part["minute"]!,
    part["second"]!,
  );
}

/** Zone offset in milliseconds, straight from the runtime's tzdata. */
export function offsetAt(timeZone: string, utc: number) {
  const whole = Math.floor(utc / 1000) * 1000;
  return localClock(timeZone, whole) - whole;
}

export function isSummerTime(timeZone: string, utc: number): boolean | null {
  const name = new Intl.DateTimeFormat("en-US", { timeZone, timeZoneName: "long" })
    .formatToParts(utc)
    .find((part) => part.type === "timeZoneName")?.value;
  if (!name) return null;
  if (/summer|daylight/i.test(name)) return true;
  return /standard/i.test(name) ? false : null;
}

interface Segment {
  start: number;
  /** Exclusive. */
  end: number;
  offset: number;
}

/** Splits a UTC span into stretches of constant offset, to the second. */
function segments(timeZone: string, from: number, to: number): Segment[] {
  const result: Segment[] = [];
  let start = from;
  let offset = offsetAt(timeZone, from);
  for (let at = from + HOUR; at <= to; at += HOUR) {
    const next = offsetAt(timeZone, at);
    if (next === offset) continue;
    let low = at - HOUR;
    let high = at;
    while (high - low > 1000) {
      const middle = low + Math.floor((high - low) / 2000) * 1000;
      if (offsetAt(timeZone, middle) === offset) low = middle;
      else high = middle;
    }
    result.push({ start, end: high, offset });
    start = high;
    offset = next;
  }
  result.push({ start, end: to, offset });
  return result;
}

const midnight = ({ year, month, day }: CalendarDate) => Date.UTC(year, month - 1, day);

/** Every UTC instant at which the local clock shows this date and time, in order. */
export function instantsOf(timeZone: string, date: CalendarDate, minutes: number): number[] {
  const local = midnight(date) + minutes * MINUTE;
  return segments(timeZone, local - DAY, local + DAY)
    .filter(({ start, end, offset }) => local - offset >= start && local - offset < end)
    .map(({ offset }) => local - offset);
}

/** First and last existing second of a local day, or null when the zone skipped that day. */
export function dayBounds(timeZone: string, date: CalendarDate) {
  const local = midnight(date);
  const parts = segments(timeZone, local - DAY, local + 2 * DAY)
    .map(({ start, end, offset }) => ({
      start: Math.max(start, local - offset),
      end: Math.min(end, local + DAY - offset),
    }))
    .filter(({ start, end }) => end > start);
  if (parts.length === 0) return null;
  return {
    first: Math.min(...parts.map((part) => part.start)),
    last: Math.max(...parts.map((part) => part.end)) - 1000,
  };
}

export function foldOption(timeZone: string, utc: number, fold: FoldOption["fold"]): FoldOption {
  return {
    fold,
    utc: new Date(utc).toISOString(),
    offsetSeconds: offsetAt(timeZone, utc) / 1000,
    summerTime: isSummerTime(timeZone, utc),
  };
}
