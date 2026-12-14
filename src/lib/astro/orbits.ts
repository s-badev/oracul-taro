import {
  BaryState,
  Body,
  HelioState,
  MakeTime,
  MassProduct,
  Rotation_EQJ_ECT,
} from "astronomy-engine";

export const INNER = ["Mercury", "Venus", "Earth", "Mars"] as const;
export const OUTER = ["Jupiter", "Saturn", "Uranus", "Neptune", "Pluto"] as const;
export type OrbitId = (typeof INNER)[number] | (typeof OUTER)[number];

export interface Orbit {
  id: OrbitId;
  /** Heliocentric position on the plane of the ecliptic of date, in AU; x points to 0° Aries. */
  at: [number, number];
  /** The orbit around it, as a closed line. */
  path: [number, number][];
}

const GIANTS = ["Jupiter", "Saturn", "Uranus", "Neptune"] as const;
const POINTS = 120;

type Vector = [number, number, number];
const dot = (a: Vector, b: Vector) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Vector, b: Vector): Vector => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const combine = (p: number, a: Vector, q: number, b: Vector) =>
  a.map((x, i) => p * x + q * b[i]!) as Vector;

/**
 * The ellipse that a position and a velocity define. Following the planet along its whole orbit
 * would take Pluto seconds of integration; on paper the two lines cannot be told apart.
 */
function ellipse(r: Vector, v: Vector, gm: number): [number, number][] {
  const distance = Math.hypot(...r);
  const size = 1 / (2 / distance - dot(v, v) / gm);
  const e = combine(dot(v, v) / gm - 1 / distance, r, -dot(r, v) / gm, v);
  const eccentricity = Math.hypot(...e);
  const axis = combine(1 / eccentricity, e, 0, e);
  const momentum = cross(r, v);
  const side = cross(combine(1 / Math.hypot(...momentum), momentum, 0, momentum), axis);
  const short = size * Math.sqrt(1 - eccentricity ** 2);
  return Array.from({ length: POINTS }, (_, i) => {
    const angle = (i / POINTS) * 2 * Math.PI;
    const point = combine(
      size * (Math.cos(angle) - eccentricity),
      axis,
      short * Math.sin(angle),
      side,
    );
    return [point[0], point[1]];
  });
}

/** Where the planets stood around the Sun, seen from above, and the orbits they moved on. */
export function orbitsAt(utc: number, ids: readonly OrbitId[]): Orbit[] {
  const time = MakeTime(new Date(utc));
  const { rot } = Rotation_EQJ_ECT(time);
  const turn = (x: number, y: number, z: number) =>
    [0, 1, 2].map((i) => rot[0]![i]! * x + rot[1]![i]! * y + rot[2]![i]! * z) as Vector;
  const sun = MassProduct(Body.Sun);
  const system = GIANTS.reduce((sum, id) => sum + MassProduct(Body[id]), sun);
  return ids.map((id) => {
    const helio = HelioState(Body[id], time);
    const [x, y] = turn(helio.x, helio.y, helio.z);
    // The distant planets go round the centre of mass, which Jupiter pulls away from the Sun.
    const far = (OUTER as readonly OrbitId[]).includes(id);
    const state = far ? BaryState(Body[id], time) : helio;
    const mass = far ? system : sun;
    const r = turn(state.x, state.y, state.z);
    const shift = [x - r[0], y - r[1]] as const;
    const path = ellipse(r, turn(state.vx, state.vy, state.vz), mass);
    return { id, at: [x, y], path: path.map(([px, py]) => [px + shift[0], py + shift[1]]) };
  });
}
