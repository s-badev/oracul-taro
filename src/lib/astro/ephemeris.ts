import {
  Body,
  Ecliptic,
  EclipticGeoMoon,
  GeoVector,
  MakeTime,
  SiderealTime,
  SunPosition,
  e_tilt,
  type AstroTime,
} from "astronomy-engine";
import { norm } from "./angles";
import type { PlanetId } from "./types";

const BODIES = {
  Mercury: Body.Mercury,
  Venus: Body.Venus,
  Mars: Body.Mars,
  Jupiter: Body.Jupiter,
  Saturn: Body.Saturn,
  Uranus: Body.Uranus,
  Neptune: Body.Neptune,
  Pluto: Body.Pluto,
} as const;

/**
 * Mean ascending lunar node (Meeus, Astronomical Algorithms, 47.7), plus nutation so that it is
 * measured from the same true equinox of date as every other point.
 */
function meanNode(time: AstroTime) {
  const t = time.tt / 36525;
  const mean =
    125.0445479 - 1934.1362891 * t + 0.0020754 * t ** 2 + t ** 3 / 467441 - t ** 4 / 60616000;
  return norm(mean + e_tilt(time).dpsi / 3600);
}

/** Apparent geocentric ecliptic longitude of date, in degrees. */
export function longitude(id: PlanetId, utc: number) {
  const time = MakeTime(new Date(utc));
  if (id === "Sun") return norm(SunPosition(time).elon);
  if (id === "Moon") return norm(EclipticGeoMoon(time).lon);
  if (id === "Node") return meanNode(time);
  return norm(Ecliptic(GeoVector(BODIES[id], time, true)).elon);
}

const HALF_HOUR = 30 * 60_000;

export function isRetrograde(id: PlanetId, utc: number) {
  // The mean node always runs backwards, so flagging it would say nothing about this chart.
  if (id === "Sun" || id === "Moon" || id === "Node") return false;
  return norm(longitude(id, utc + HALF_HOUR) - longitude(id, utc - HALF_HOUR)) > 180;
}

/** Local apparent sidereal time as an angle, and the true obliquity; both in degrees. */
export function skyFrame(utc: number, lon: number) {
  const time = MakeTime(new Date(utc));
  return { ramc: norm(SiderealTime(time) * 15 + lon), obliquity: e_tilt(time).tobl };
}
