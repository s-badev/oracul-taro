export type HouseSystem = "placidus" | "whole_sign";
export type Fold = "earlier" | "later";

export interface ChartInput {
  /** Local calendar date, YYYY-MM-DD. */
  date: string;
  /** Local clock time, HH:MM, or null when the birth time is unknown. */
  time: string | null;
  lat: number;
  lon: number;
  /** IANA zone name, e.g. Europe/Sofia. */
  timeZone: string;
  houseSystem: HouseSystem;
  /** Picks one of the two instants when the clock was turned back over this time. */
  fold?: Fold | undefined;
}

export const PLANET_IDS = [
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
  "Node",
] as const;
export type PlanetId = (typeof PLANET_IDS)[number];
export type AngleId = "ASC" | "MC";
export type PointId = PlanetId | AngleId;

export interface ChartPoint {
  id: PlanetId;
  /** Apparent geocentric ecliptic longitude, true equinox of date, 0–360. */
  lon: number;
  /** 0 = Aries … 11 = Pisces. */
  sign: number;
  /** Degrees inside the sign, 0–30. */
  degree: number;
  retrograde: boolean;
  /** 1–12, or null when the birth time is unknown. */
  house: number | null;
  /** Unknown time only: longitude at the first and last existing moment of the local day. */
  dayRange: { start: number; end: number } | null;
  /** Unknown time only: [first, last] sign when the point changes sign during the day. */
  signChange: [number, number] | null;
}

export interface ChartAngle {
  lon: number;
  sign: number;
  degree: number;
  house: number;
}

export type AspectType = "conjunction" | "opposition" | "trine" | "square" | "sextile";

export interface Aspect {
  a: PointId;
  b: PointId;
  type: AspectType;
  /** Distance from the exact angle, in degrees. */
  orb: number;
}

export type ChartWarning =
  | "time_unknown"
  | "sign_changes_during_day"
  | "placidus_unavailable_at_latitude"
  | "placidus_did_not_converge";

export interface Chart {
  /** ISO instant the positions were computed for. */
  utc: string;
  /** Seconds east of UTC in force at that instant. */
  offsetSeconds: number;
  /** Whether summer time was in force; null when the zone data does not say. */
  summerTime: boolean | null;
  timeKnown: boolean;
  points: ChartPoint[];
  asc: ChartAngle | null;
  mc: ChartAngle | null;
  /** Twelve longitudes, house I first; null when the birth time is unknown. */
  cusps: number[] | null;
  houseSystem: { requested: HouseSystem; used: HouseSystem | null };
  aspects: Aspect[];
  warnings: ChartWarning[];
}

export interface FoldOption {
  fold: Fold;
  utc: string;
  offsetSeconds: number;
  summerTime: boolean | null;
}

export type ChartError =
  | {
      code: "invalid_input";
      field: "date" | "time" | "lat" | "lon" | "timeZone" | "houseSystem" | "fold";
    }
  | { code: "invalid_date" }
  | { code: "nonexistent_time" }
  | { code: "ambiguous_time"; options: [FoldOption, FoldOption] };

export type ChartResult = { ok: true; chart: Chart } | { ok: false; error: ChartError };
