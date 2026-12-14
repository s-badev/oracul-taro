import {
  Body,
  Constellation,
  Equator,
  Horizon,
  MakeTime,
  Observer,
  Rotation_ECT_EQD,
  Rotation_EQD_HOR,
  Rotation_EQJ_HOR,
  type RotationMatrix,
} from "astronomy-engine";
import { RAD } from "./angles";
import { dayBounds, parseDate } from "./time";
import type { ChartInput, PlanetId } from "./types";

/** The ten bodies that stand in the sky; the lunar node is only a point of the orbit. */
export const BODY_IDS = [
  "Sun",
  "Moon",
  "Mercury",
  "Venus",
  "Mars",
  "Jupiter",
  "Saturn",
  "Uranus",
  "Neptune",
  "Pluto",
] as const satisfies readonly PlanetId[];
export type BodyId = (typeof BODY_IDS)[number];

export interface HorizontalPoint {
  /** Degrees above the horizon; negative below it. No refraction. */
  alt: number;
  /** Degrees from north through east. */
  az: number;
}

/** A direction as [north, west, up], of length 1. */
export type Direction = readonly [number, number, number];

const equator = (id: BodyId, utc: number, observer: Observer, ofDate: boolean) =>
  Equator(Body[id], new Date(utc), observer, ofDate, true);

/** Where a body stands for an observer on the ground, without refraction. */
export function horizontal(id: BodyId, utc: number, lat: number, lon: number): HorizontalPoint {
  const observer = new Observer(lat, lon, 0);
  const { ra, dec } = equator(id, utc, observer, true);
  const { altitude, azimuth } = Horizon(new Date(utc), observer, ra, dec);
  return { alt: altitude, az: azimuth };
}

/** The three-letter code of the constellation a body is seen in. */
export function constellation(id: BodyId, utc: number, lat: number, lon: number) {
  const { ra, dec } = equator(id, utc, new Observer(lat, lon, 0), false);
  return Constellation(ra, dec).symbol;
}

/** Every constellation a body passes through on the local day, in order; for an unknown hour. */
export function constellationsOfDay(id: BodyId, input: ChartInput): string[] {
  const date = parseDate(input.date);
  const bounds = date && date !== "invalid" ? dayBounds(input.timeZone, date) : null;
  if (!bounds) return [];
  // The Moon crosses 13° a day and can clip a corner; the others are told by the ends alone.
  const steps = id === "Moon" ? 24 : 1;
  const step = (bounds.last - bounds.first) / steps;
  const seen = Array.from({ length: steps + 1 }, (_, i) =>
    constellation(id, bounds.first + i * step, input.lat, input.lon),
  );
  return [...new Set(seen)];
}

const sphere = (lon: number, lat: number): Direction => [
  Math.cos(lat * RAD) * Math.cos(lon * RAD),
  Math.cos(lat * RAD) * Math.sin(lon * RAD),
  Math.sin(lat * RAD),
];

const turn = ({ rot }: RotationMatrix, [x, y, z]: Direction): Direction =>
  [0, 1, 2].map((i) => rot[0]![i]! * x + rot[1]![i]! * y + rot[2]![i]! * z) as unknown as Direction;

/** Turns J2000 right ascension and declination, in degrees, into directions over a place. */
export function starTurner(utc: number, lat: number, lon: number) {
  const rotation = Rotation_EQJ_HOR(new Date(utc), new Observer(lat, lon, 0));
  return (ra: number, dec: number) => turn(rotation, sphere(ra, dec));
}

/** The ecliptic of date as a closed ring of directions over a place, three degrees apart. */
export function eclipticOver(utc: number, lat: number, lon: number): Direction[] {
  const time = MakeTime(new Date(utc));
  const toEquator = Rotation_ECT_EQD(time);
  const toHorizon = Rotation_EQD_HOR(time, new Observer(lat, lon, 0));
  return Array.from({ length: 120 }, (_, i) => turn(toHorizon, turn(toEquator, sphere(i * 3, 0))));
}
