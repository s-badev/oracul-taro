import { Body, Illumination, SearchMoonPhase } from "astronomy-engine";
import { norm } from "./angles";
import { longitude } from "./ephemeris";

const DAY = 86_400_000;

export interface MoonMonth {
  /** Ecliptic longitude of the Moon minus that of the Sun: 0 new, 90, 180 full, 270. */
  phase: number;
  /** Lit share of the disc, 0–1. */
  lit: number;
  /** Days since the last new moon. */
  age: number;
  /** New, first quarter, full, last quarter and the next new moon. */
  quarters: { utc: number; day: number }[];
}

function quarter(target: number, from: number, days: number) {
  const found = SearchMoonPhase(target, new Date(from), days);
  if (!found) throw new Error(`Moon phase ${target} not found`);
  return found.date.getTime();
}

/** The lunar month around an instant. */
export function moonMonth(utc: number): MoonMonth {
  const start = quarter(0, utc, -31);
  // A quarter follows the previous one after 6.5 to 8.5 days.
  const instants = [start];
  for (const target of [90, 180, 270, 0])
    instants.push(quarter(target, instants.at(-1)! + 5 * DAY, 6));
  return {
    phase: norm(longitude("Moon", utc) - longitude("Sun", utc)),
    lit: Illumination(Body.Moon, new Date(utc)).phase_fraction,
    age: (utc - start) / DAY,
    quarters: instants.map((at) => ({ utc: at, day: (at - start) / DAY })),
  };
}
