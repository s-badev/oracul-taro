import { RAD, norm, signOf } from "./angles";

const CONVERGED = 1e-9;
const MAX_STEPS = 200;

/** Ecliptic longitude of the point that has this right ascension. */
const fromRightAscension = (ra: number, obliquity: number) =>
  norm(Math.atan2(Math.sin(ra * RAD), Math.cos(ra * RAD) * Math.cos(obliquity * RAD)) / RAD);

export function angles(ramc: number, obliquity: number, lat: number) {
  const r = ramc * RAD;
  const e = obliquity * RAD;
  const mc = fromRightAscension(ramc, obliquity);
  let asc = norm(
    Math.atan2(Math.cos(r), -(Math.sin(r) * Math.cos(e) + Math.tan(lat * RAD) * Math.sin(e))) / RAD,
  );
  // Inside the polar circles the formula can return the setting point; keep ASC east of MC.
  if (norm(asc - mc) >= 180) asc = norm(asc + 180);
  return { asc, mc };
}

/**
 * One intermediate Placidus cusp: the ecliptic point whose distance from the meridian is the given
 * share of its own semi-arc. Returns null unless the iteration demonstrably settles.
 */
function placidusCusp(
  ramc: number,
  obliquity: number,
  lat: number,
  share: number,
  aboveHorizon: boolean,
): number | null {
  const tanLat = Math.tan(lat * RAD);
  let ra = aboveHorizon ? ramc + 90 * share : ramc + 180 - 90 * share;
  for (let step = 0; step < MAX_STEPS; step++) {
    const lon = fromRightAscension(ra, obliquity);
    const declination = Math.asin(Math.sin(obliquity * RAD) * Math.sin(lon * RAD));
    const sinDifference = tanLat * Math.tan(declination);
    if (Math.abs(sinDifference) > 1) return null;
    const difference = Math.asin(sinDifference) / RAD;
    const next = aboveHorizon
      ? ramc + (90 + difference) * share
      : ramc + 180 - (90 - difference) * share;
    if (Math.abs(next - ra) < CONVERGED) return fromRightAscension(next, obliquity);
    ra = next;
  }
  return null;
}

/** Placidus cusps I–XII, or null when any cusp fails to converge. */
export function placidus(
  ramc: number,
  obliquity: number,
  lat: number,
  asc: number,
  mc: number,
): number[] | null {
  const c11 = placidusCusp(ramc, obliquity, lat, 1 / 3, true);
  const c12 = placidusCusp(ramc, obliquity, lat, 2 / 3, true);
  const c2 = placidusCusp(ramc, obliquity, lat, 2 / 3, false);
  const c3 = placidusCusp(ramc, obliquity, lat, 1 / 3, false);
  if (c11 === null || c12 === null || c2 === null || c3 === null) return null;
  const half = [asc, c2, c3, norm(mc + 180), norm(c11 + 180), norm(c12 + 180)];
  const cusps = [...half, ...half.map((cusp) => norm(cusp + 180))];
  // Twelve houses have to go round the zodiac exactly once, in order.
  const widths = cusps.map((cusp, i) => norm(cusps[(i + 1) % 12]! - cusp));
  const total = widths.reduce((sum, width) => sum + width, 0);
  return Math.abs(total - 360) < 1e-6 ? cusps : null;
}

export const wholeSign = (asc: number) =>
  Array.from({ length: 12 }, (_, i) => norm((signOf(asc) + i) * 30));

export function houseOf(lon: number, cusps: number[]) {
  const index = cusps.findIndex((cusp, i) => norm(lon - cusp) < norm(cusps[(i + 1) % 12]! - cusp));
  return index + 1;
}
