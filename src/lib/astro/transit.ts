import { separation, signOf } from "./angles";
import { ASPECT_ANGLES, ASPECT_TYPES } from "./aspects";
import { longitude } from "./ephemeris";
import { houseOf } from "./houses";
import { instantsOf, parseDate } from "./time";
import type { AspectType, Chart, PointId } from "./types";

const MAX_ORB = 4;

export interface MoonTransit {
  lon: number;
  sign: number;
  /** null when the chart has no houses. */
  house: number | null;
  /** The tightest major aspect within 4°, if there is one. */
  aspect: { to: PointId; type: AspectType; orb: number } | null;
}

/** The Moon at noon of a local date, against a natal chart. */
export function moonTransit(chart: Chart, date: string, timeZone: string): MoonTransit | null {
  const day = parseDate(date);
  if (!day || day === "invalid") return null;
  const noon = instantsOf(timeZone, day, 12 * 60)[0];
  if (noon === undefined) return null;
  const lon = longitude("Moon", noon);

  const natal: { id: PointId; at: number[] }[] = chart.points.map((point) => ({
    id: point.id,
    // Without a birth time the aspect has to hold wherever the point was during that day.
    at: point.dayRange ? [point.lon, point.dayRange.start, point.dayRange.end] : [point.lon],
  }));
  if (chart.asc) natal.push({ id: "ASC", at: [chart.asc.lon] });
  if (chart.mc) natal.push({ id: "MC", at: [chart.mc.lon] });

  let aspect: MoonTransit["aspect"] = null;
  for (const { id, at } of natal) {
    for (const type of ASPECT_TYPES) {
      const orbs = at.map((natalLon) => Math.abs(separation(lon, natalLon) - ASPECT_ANGLES[type]));
      if (orbs.every((orb) => orb <= MAX_ORB) && (!aspect || orbs[0]! < aspect.orb))
        aspect = { to: id, type, orb: orbs[0]! };
    }
  }
  return { lon, sign: signOf(lon), house: chart.cusps && houseOf(lon, chart.cusps), aspect };
}
