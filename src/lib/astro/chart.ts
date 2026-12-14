import { degreeInSign, signOf } from "./angles";
import { findAspects, type Position } from "./aspects";
import { isRetrograde, longitude, skyFrame } from "./ephemeris";
import { angles, houseOf, placidus, wholeSign } from "./houses";
import {
  dayBounds,
  foldOption,
  instantsOf,
  isSummerTime,
  isTimeZone,
  offsetAt,
  parseDate,
  parseTime,
} from "./time";
import {
  PLANET_IDS,
  type Chart,
  type ChartError,
  type ChartInput,
  type ChartPoint,
  type ChartResult,
  type ChartWarning,
  type HouseSystem,
} from "./types";

const NOON = 12 * 60;

const fail = (error: ChartError): ChartResult => ({ ok: false, error });
const inRange = (value: number, limit: number) =>
  Number.isFinite(value) && Math.abs(value) <= limit;

const positionsAt = (utc: number): Position[] =>
  PLANET_IDS.map((id) => ({ id, lon: longitude(id, utc) }));

export function computeChart(input: ChartInput): ChartResult {
  const invalid = (field: Extract<ChartError, { code: "invalid_input" }>["field"]) =>
    fail({ code: "invalid_input", field });

  if (!inRange(input.lat, 90)) return invalid("lat");
  if (!inRange(input.lon, 180)) return invalid("lon");
  if (!isTimeZone(input.timeZone)) return invalid("timeZone");
  if (input.houseSystem !== "placidus" && input.houseSystem !== "whole_sign")
    return invalid("houseSystem");
  if (input.fold !== undefined && input.fold !== "earlier" && input.fold !== "later")
    return invalid("fold");

  const date = parseDate(input.date);
  if (date === null) return invalid("date");
  if (date === "invalid") return fail({ code: "invalid_date" });

  if (input.time === null) {
    const bounds = dayBounds(input.timeZone, date);
    if (!bounds) return fail({ code: "nonexistent_time" });
    // Noon itself can fall in a clock change; the middle of the day then stands in for it.
    const noon =
      instantsOf(input.timeZone, date, NOON)[0] ??
      Math.round((bounds.first + bounds.last) / 2000) * 1000;
    return { ok: true, chart: chartWithoutTime(input, noon, bounds) };
  }

  const minutes = parseTime(input.time);
  if (minutes === null) return invalid("time");
  const [earlier, later] = instantsOf(input.timeZone, date, minutes);
  if (earlier === undefined) return fail({ code: "nonexistent_time" });
  if (later !== undefined && input.fold === undefined) {
    return fail({
      code: "ambiguous_time",
      options: [
        foldOption(input.timeZone, earlier, "earlier"),
        foldOption(input.timeZone, later, "later"),
      ],
    });
  }
  const utc = later !== undefined && input.fold === "later" ? later : earlier;
  return { ok: true, chart: chartWithTime(input, utc) };
}

const moment = (timeZone: string, utc: number) => ({
  utc: new Date(utc).toISOString(),
  offsetSeconds: offsetAt(timeZone, utc) / 1000,
  summerTime: isSummerTime(timeZone, utc),
});

function chartWithTime(input: ChartInput, utc: number): Chart {
  const { ramc, obliquity } = skyFrame(utc, input.lon);
  const { asc, mc } = angles(ramc, obliquity, input.lat);
  const warnings: ChartWarning[] = [];
  let used: HouseSystem = "whole_sign";
  let cusps = wholeSign(asc);

  if (input.houseSystem === "placidus") {
    if (Math.abs(input.lat) >= 90 - obliquity) {
      warnings.push("placidus_unavailable_at_latitude");
    } else {
      const computed = placidus(ramc, obliquity, input.lat, asc, mc);
      if (computed) {
        cusps = computed;
        used = "placidus";
      } else {
        warnings.push("placidus_did_not_converge");
      }
    }
  }

  const positions = positionsAt(utc);
  const angle = (lon: number) => ({
    lon,
    sign: signOf(lon),
    degree: degreeInSign(lon),
    house: houseOf(lon, cusps),
  });

  return {
    ...moment(input.timeZone, utc),
    timeKnown: true,
    points: PLANET_IDS.map((id, i): ChartPoint => {
      const lon = positions[i]!.lon;
      return {
        id,
        lon,
        sign: signOf(lon),
        degree: degreeInSign(lon),
        retrograde: isRetrograde(id, utc),
        house: houseOf(lon, cusps),
        dayRange: null,
        signChange: null,
      };
    }),
    asc: angle(asc),
    mc: angle(mc),
    cusps,
    houseSystem: { requested: input.houseSystem, used },
    aspects: findAspects([...positions, { id: "ASC", lon: asc }, { id: "MC", lon: mc }]),
    warnings,
  };
}

function chartWithoutTime(
  input: ChartInput,
  noon: number,
  bounds: { first: number; last: number },
): Chart {
  const positions = positionsAt(noon);
  const quarter = (bounds.last - bounds.first) / 4;
  // The ends of the day decide; the moments between them catch a planet turning around.
  const day = [0, 1, 2, 3, 4].map((i) => positionsAt(bounds.first + i * quarter));
  const start = day[0]!;
  const end = day[4]!;
  const dayAspects = day.map(
    (at) => new Set(findAspects(at).map(({ a, b, type }) => `${a} ${type} ${b}`)),
  );

  const points = PLANET_IDS.map((id, i): ChartPoint => {
    const lon = positions[i]!.lon;
    const first = signOf(start[i]!.lon);
    const last = signOf(end[i]!.lon);
    return {
      id,
      lon,
      sign: signOf(lon),
      degree: degreeInSign(lon),
      retrograde: isRetrograde(id, noon),
      house: null,
      dayRange: { start: start[i]!.lon, end: end[i]!.lon },
      signChange: first === last ? null : [first, last],
    };
  });

  return {
    ...moment(input.timeZone, noon),
    timeKnown: false,
    points,
    asc: null,
    mc: null,
    cusps: null,
    houseSystem: { requested: input.houseSystem, used: null },
    aspects: findAspects(positions).filter(({ a, b, type }) =>
      dayAspects.every((held) => held.has(`${a} ${type} ${b}`)),
    ),
    warnings: points.some((point) => point.signChange)
      ? ["time_unknown", "sign_changes_during_day"]
      : ["time_unknown"],
  };
}
