import { separation } from "./angles";
import type { Aspect, AspectType, PointId } from "./types";

export const ASPECT_ANGLES: Record<AspectType, number> = {
  conjunction: 0,
  opposition: 180,
  trine: 120,
  square: 90,
  sextile: 60,
};

/** [base, with the Sun or the Moon, to ASC, MC or the node]. */
const ORBS: Record<AspectType, [number, number, number]> = {
  conjunction: [8, 9, 4],
  opposition: [8, 9, 4],
  trine: [7, 8, 3.5],
  square: [7, 8, 3.5],
  sextile: [5, 6, 2.5],
};

export const ASPECT_TYPES = Object.keys(ASPECT_ANGLES) as AspectType[];

const isSensitive = (id: PointId) => id === "ASC" || id === "MC" || id === "Node";
const isLight = (id: PointId) => id === "Sun" || id === "Moon";

export function maxOrb(type: AspectType, a: PointId, b: PointId) {
  const [base, light, sensitive] = ORBS[type];
  if (isSensitive(a) || isSensitive(b)) return sensitive;
  return isLight(a) || isLight(b) ? light : base;
}

export interface Position {
  id: PointId;
  lon: number;
}

/** All major aspects, tightest first. ASC–MC is skipped: it describes the houses, not the sky. */
export function findAspects(positions: Position[]): Aspect[] {
  const found: Aspect[] = [];
  positions.forEach((a, i) => {
    for (const b of positions.slice(i + 1)) {
      if (a.id === "ASC" && b.id === "MC") continue;
      for (const type of ASPECT_TYPES) {
        const orb = Math.abs(separation(a.lon, b.lon) - ASPECT_ANGLES[type]);
        if (orb <= maxOrb(type, a.id, b.id)) found.push({ a: a.id, b: b.id, type, orb });
      }
    }
  });
  return found.sort((x, y) => x.orb - y.orb);
}
