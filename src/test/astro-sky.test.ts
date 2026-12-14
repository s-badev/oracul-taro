import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CONSTELLATION_NAMES, LABELLED } from "@/data/astro-constellations";
import { Constellation } from "astronomy-engine";
import {
  BODY_IDS,
  INNER,
  OUTER,
  balanceOf,
  computeChart,
  constellation,
  constellationsOfDay,
  eclipticOver,
  horizontal,
  moonMonth,
  orbitsAt,
  starTurner,
  type Chart,
  type ChartInput,
} from "@/lib/astro";
import { separation } from "@/lib/astro/angles";

const SOFIA = { lat: 42.6977, lon: 23.3219, timeZone: "Europe/Sofia" };
const VARNA = { lat: 43.2141, lon: 27.9147, timeZone: "Europe/Sofia" };
const SYDNEY = { lat: -33.87, lon: 151.21, timeZone: "Australia/Sydney" };

const input = (place: typeof SOFIA, date: string, time: string | null): ChartInput => ({
  ...place,
  date,
  time,
  houseSystem: "placidus",
});
function chart(value: ChartInput): Chart {
  const result = computeChart(value);
  if (!result.ok) throw new Error(result.error.code);
  return result.chart;
}

/**
 * Swiss Ephemeris 2.10.03: topocentric altitude and azimuth from north, without refraction; the
 * elongation of the Moon from the Sun and its lit share.
 */
const REFERENCES = [
  {
    place: SOFIA,
    date: "1990-03-15",
    time: "14:30",
    elongation: 225.3348,
    lit: 0.8508,
    bodies: {
      Sun: [38.305, 217.526],
      Moon: [-65.167, 332.164],
      Mercury: [34.557, 218.536],
      Venus: [1.954, 247.616],
      Mars: [-5.584, 247.198],
      Jupiter: [31.639, 86.083],
      Saturn: [-13.165, 253.157],
      Uranus: [-25.357, 260.735],
      Neptune: [-20.491, 258.741],
      Pluto: [-43.071, 323.344],
    },
  },
  {
    place: VARNA,
    date: "1944-01-15",
    time: "06:00",
    elongation: 231.9787,
    lit: 0.8083,
    bodies: {
      Sun: [-7.105, 112.693],
      Moon: [34.992, 245.049],
      Mercury: [3.695, 121.588],
      Venus: [17.77, 143.904],
      Mars: [-18.821, 334.845],
      Jupiter: [25.196, 265.68],
      Saturn: [-13.579, 318.704],
      Uranus: [-21.145, 333.188],
      Neptune: [37.822, 222.16],
      Pluto: [19.766, 284.361],
    },
  },
  {
    place: SYDNEY,
    date: "2001-01-15",
    time: "10:00",
    elongation: 250.3431,
    lit: 0.6686,
    bodies: {
      Sun: [47.558, 84.843],
      Moon: [18.904, 287.618],
      Mercury: [36.009, 91.636],
      Venus: [1.839, 97.803],
      Mars: [56.936, 298.362],
      Jupiter: [-72.652, 141.918],
      Saturn: [-66.237, 131.58],
      Uranus: [23.975, 93.28],
      Neptune: [36.948, 88.687],
      Pluto: [68.139, 9.087],
    },
  },
] as const;
const TOLERANCE = 0.1;
const RAD = Math.PI / 180;

describe("the sky over a place", () => {
  it.each(REFERENCES)("matches Swiss Ephemeris on $date", ({ place, date, time, bodies }) => {
    const utc = Date.parse(chart(input(place, date, time)).utc);
    for (const id of BODY_IDS) {
      const { alt, az } = horizontal(id, utc, place.lat, place.lon);
      const [expectedAlt, expectedAz] = bodies[id];
      expect(Math.abs(alt - expectedAlt), `${id} altitude`).toBeLessThan(TOLERANCE);
      expect(separation(az, expectedAz), `${id} azimuth`).toBeLessThan(TOLERANCE);
    }
  });

  it.each(REFERENCES)("turns the stars together with the planets on $date", ({ place, ...at }) => {
    const utc = Date.parse(chart(input(place, at.date, at.time)).utc);
    // A star on the Sun's J2000 position has to stand where the Sun stands.
    const direction = starTurner(utc, place.lat, place.lon);
    const ring = eclipticOver(utc, place.lat, place.lon);
    const { alt, az } = horizontal("Sun", utc, place.lat, place.lon);
    const sun = [
      Math.cos(alt * RAD) * Math.cos(az * RAD),
      -Math.cos(alt * RAD) * Math.sin(az * RAD),
      Math.sin(alt * RAD),
    ];
    const angle = (a: readonly number[], b: readonly number[]) =>
      Math.acos(
        Math.min(
          1,
          a.reduce((sum, x, i) => sum + x * b[i]!, 0),
        ),
      ) / RAD;
    expect(Math.min(...ring.map((point) => angle(point, sun)))).toBeLessThan(1.6);
    // Polaris stays within a degree of the pole, whose height is the latitude.
    expect(Math.abs(Math.asin(direction(37.95, 89.26)[2]) / RAD - place.lat)).toBeLessThan(1);
  });

  it("names the constellations of a known chart", () => {
    const utc = Date.parse(chart(input(SOFIA, "1990-03-15", "14:30")).utc);
    const name = (id: (typeof BODY_IDS)[number]) =>
      CONSTELLATION_NAMES[constellation(id, utc, SOFIA.lat, SOFIA.lon)];
    expect([name("Sun"), name("Mercury"), name("Moon")]).toEqual(["Риби", "Водолей", "Везни"]);
    expect(constellationsOfDay("Sun", input(SOFIA, "1990-03-15", null))).toEqual(["Psc"]);
    expect(constellationsOfDay("Moon", input(SOFIA, "1990-03-17", null))).toEqual(["Lib", "Sco"]);
  });

  it("has a Bulgarian name for every constellation there is", () => {
    const codes = new Set<string>();
    for (let dec = -89; dec <= 89; dec++)
      for (let ra = 0; ra < 24; ra += 0.1) codes.add(Constellation(ra, dec).symbol);
    expect(codes.size).toBe(88);
    expect(Object.keys(CONSTELLATION_NAMES).sort()).toEqual([...codes].sort());
    for (const name of Object.values(CONSTELLATION_NAMES))
      expect(name).toMatch(/^[А-Я][а-я ВЮС]+$/);
    expect(new Set(Object.values(CONSTELLATION_NAMES)).size).toBe(88);
    expect(LABELLED.filter((code) => !codes.has(code))).toEqual([]);
  });

  it("ships the stars with their licence", () => {
    const map = JSON.parse(readFileSync("public/sky/stars.json", "utf8"));
    expect(map.stars).toHaveLength(1627);
    expect(Math.max(...map.stars.map((star: number[]) => star[2]))).toBeLessThanOrEqual(5);
    expect(map.stars[0]).toEqual([101.29, -16.72, -1.44]);
    expect(Object.keys(map.names).sort()).toEqual(Object.keys(CONSTELLATION_NAMES).sort());
    const licence = readFileSync("public/licenses/d3-celestial.txt", "utf8");
    expect(licence).toContain("Copyright (c) 2015, Olaf Frohn");
    expect(licence).toContain("Redistributions in binary form must reproduce");
  });
});

describe("the Moon", () => {
  it.each(REFERENCES)("matches Swiss Ephemeris on $date", ({ place, date, time, ...moon }) => {
    const month = moonMonth(Date.parse(chart(input(place, date, time)).utc));
    expect(separation(month.phase, moon.elongation)).toBeLessThan(TOLERANCE);
    expect(month.lit).toBeCloseTo(moon.lit, 2);
  });

  it("finds the month around every day of a year", () => {
    for (let day = 0; day < 365; day += 0.7) {
      const utc = Date.UTC(1990, 0, 1) + day * 86_400_000;
      const { phase, age, quarters } = moonMonth(utc);
      const days = quarters.map((quarter) => quarter.day);
      expect(days).toEqual([...days].sort((a, b) => a - b));
      expect(days[0]).toBe(0);
      expect(age).toBeGreaterThanOrEqual(0);
      expect(age).toBeLessThanOrEqual(days[4]! + 1e-3);
      expect(days[4]).toBeGreaterThan(29);
      expect(days[4]).toBeLessThan(30);
      // Waxing before the full moon, waning after it.
      if (Math.abs(age - days[2]!) > 0.01 && age > 0.01)
        expect(phase < 180, String(day)).toBe(age < days[2]!);
    }
  });
});

describe("the planets around the Sun", () => {
  it("reproduces the positions of the approved mock", () => {
    const orbits = orbitsAt(Date.UTC(1990, 2, 15, 12, 30), [...INNER, ...OUTER]);
    const expected = {
      Mercury: [0.3576, -0.1144],
      Venus: [-0.6331, -0.346],
      Earth: [-0.9902, 0.0924],
      Mars: [0.0086, -1.4536],
      Jupiter: [-1.11, 5.0571],
      Saturn: [3.1544, -9.5119],
      Uranus: [2.1538, -19.2731],
      Neptune: [6.5474, -29.4867],
      Pluto: [-19.8424, -20.5645],
    };
    for (const { id, at } of orbits) {
      expect(at[0], id).toBeCloseTo(expected[id][0]!, 2);
      expect(at[1], id).toBeCloseTo(expected[id][1]!, 2);
    }
  });

  it("puts every planet on a closed orbit of the right size", () => {
    const sizes = { Mercury: 0.387, Venus: 0.723, Earth: 1, Mars: 1.524 };
    const far = { Jupiter: 5.2, Saturn: 9.54, Uranus: 19.2, Neptune: 30.1, Pluto: 39.5 };
    for (const year of [1801, 1944, 1990, 2026, 2199])
      for (const { id, at, path } of orbitsAt(Date.UTC(year, 5, 1), [...INNER, ...OUTER])) {
        const size = { ...sizes, ...far }[id];
        const gaps = path.map(([x, y]) => Math.hypot(x - at[0], y - at[1]));
        // Never further from the line than half a step along it.
        expect(Math.min(...gaps), `${id} ${year}`).toBeLessThan(size * 0.035);
        const across = Math.max(
          ...path.map(([x, y]) => Math.hypot(x - path[0]![0], y - path[0]![1])),
        );
        // Seen from above, Pluto's tilted orbit is foreshortened a little.
        expect(across / 2 / size, `${id} ${year}`).toBeGreaterThan(0.95);
        expect(across / 2 / size, `${id} ${year}`).toBeLessThan(1.03);
      }
  });

  it("stays quick enough not to block the page", () => {
    const start = performance.now();
    orbitsAt(Date.UTC(1961, 3, 12), [...INNER, ...OUTER]);
    expect(performance.now() - start).toBeLessThan(200);
  });
});

describe("elements and qualities", () => {
  it("counts the ten bodies of a known chart", () => {
    const balance = balanceOf(chart(input(SOFIA, "1990-03-15", "14:30")));
    expect(balance.counted).toBe(10);
    expect(balance.elements).toEqual([0, 3, 2, 5]);
    expect(balance.qualities.reduce((a, b) => a + b)).toBe(10);
    expect([balance.empty, balance.skipped]).toEqual([[0], []]);
  });

  it("leaves out a body that changes sign on a day without an hour", () => {
    const balance = balanceOf(chart(input(SOFIA, "1990-03-17", null)));
    expect(balance.skipped).toEqual(["Moon"]);
    expect(balance.counted).toBe(9);
    expect(balance.elements.reduce((a, b) => a + b)).toBe(9);
    // The Moon may have been in Sagittarius, so fire cannot be called empty.
    expect([balance.elements[0], balance.empty]).toEqual([0, []]);
  });
});
