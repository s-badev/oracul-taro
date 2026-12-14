import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { computeChart, moonTransit, norm, type Chart, type ChartInput } from "@/lib/astro";
import { separation } from "@/lib/astro/angles";
import { maxOrb } from "@/lib/astro/aspects";
import { skyFrame } from "@/lib/astro/ephemeris";
import { angles, placidus } from "@/lib/astro/houses";
import { dayBounds } from "@/lib/astro/time";

const SIGNS = "Ari Tau Gem Can Leo Vir Lib Sco Sag Cap Aqu Pis".split(" ");
const at = (text: string) => {
  const [, sign, degrees, minutes] = /^(\w{3}) (\d+)°(\d+)$/.exec(text)!;
  return SIGNS.indexOf(sign!) * 30 + Number(degrees) + Number(minutes) / 60;
};

const SOFIA = { lat: 42.6977, lon: 23.3219, timeZone: "Europe/Sofia" };
const PLOVDIV = { lat: 42.1354, lon: 24.7453, timeZone: "Europe/Sofia" };
const VARNA = { lat: 43.2141, lon: 27.9147, timeZone: "Europe/Sofia" };
const SYDNEY = { lat: -33.87, lon: 151.21, timeZone: "Australia/Sydney" };
const TROMSO = { lat: 69.65, lon: 18.96, timeZone: "Europe/Oslo" };

const input = (
  place: { lat: number; lon: number; timeZone: string },
  date: string,
  time: string | null,
  more: Partial<ChartInput> = {},
): ChartInput => ({ ...place, date, time, houseSystem: "placidus", ...more });

function chart(value: ChartInput): Chart {
  const result = computeChart(value);
  if (!result.ok) throw new Error(result.error.code);
  return result.chart;
}
const error = (value: ChartInput) => {
  const result = computeChart(value);
  return result.ok ? null : result.error;
};
const lonOf = (c: Chart, id: string) => c.points.find((p) => p.id === id)!.lon;

/** Swiss Ephemeris, Placidus: UTC, Sun, Moon, ASC, MC, cusp II. */
const REFERENCES = [
  [
    SOFIA,
    "1990-03-15",
    "14:30",
    "1990-03-15T12:30",
    "Pis 24°40",
    "Sco 10°00",
    "Leo 8°46",
    "Ari 25°33",
    "Leo 28°58",
  ],
  [
    SOFIA,
    "1985-07-15",
    "08:00",
    "1985-07-15T05:00",
    "Can 22°39",
    "Gem 19°38",
    "Leo 14°39",
    "Tau 3°33",
    "Vir 5°26",
  ],
  [
    PLOVDIV,
    "1975-07-15",
    "12:00",
    "1975-07-15T10:00",
    "Can 22°19",
    "Lib 16°59",
    "Lib 13°36",
    "Can 16°01",
    "Sco 10°28",
  ],
  [
    SOFIA,
    "1943-07-15",
    "12:00",
    "1943-07-15T10:00",
    "Can 22°03",
    "Sag 22°31",
    "Lib 12°13",
    "Can 14°28",
    "Sco 8°55",
  ],
  [
    VARNA,
    "1944-01-15",
    "06:00",
    "1944-01-15T05:00",
    "Cap 23°56",
    "Vir 15°54",
    "Cap 12°01",
    "Sco 8°50",
    "Aqu 25°56",
  ],
  [
    SYDNEY,
    "2001-01-15",
    "10:00",
    "2001-01-14T23:00",
    "Cap 24°51",
    "Lib 5°12",
    "Pis 13°43",
    "Sag 12°10",
    "Ari 9°44",
  ],
  [
    TROMSO,
    "2000-06-15",
    "12:00",
    "2000-06-15T10:00",
    "Gem 24°36",
    "Sag 7°54",
    "Vir 21°27",
    "Gem 14°17",
    null,
  ],
] as const;

const TOLERANCE = 2 / 60;

describe("Swiss Ephemeris references", () => {
  it.each(REFERENCES)("%o %s %s", (place, date, time, utc, sun, moon, asc, mc, second) => {
    const c = chart(input(place, date, time));
    expect(c.utc.slice(0, 16)).toBe(utc);
    const off: [string, number][] = [
      ["Sun", separation(lonOf(c, "Sun"), at(sun))],
      ["Moon", separation(lonOf(c, "Moon"), at(moon))],
      ["ASC", separation(c.asc!.lon, at(asc))],
      ["MC", separation(c.mc!.lon, at(mc))],
    ];
    if (second) off.push(["II", separation(c.cusps![1]!, at(second))]);
    for (const [name, difference] of off) expect(difference, name).toBeLessThanOrEqual(TOLERANCE);
    if (second) {
      expect(c.houseSystem.used).toBe("placidus");
      expect(c.warnings).toEqual([]);
    } else {
      expect(c.houseSystem).toEqual({ requested: "placidus", used: "whole_sign" });
      expect(c.warnings).toEqual(["placidus_unavailable_at_latitude"]);
      expect(c.cusps![0]! % 30).toBe(0);
    }
  });

  it("reproduces the positions and aspects published in the approved mock", () => {
    const html = readFileSync("docs/astro/mock.html", "utf8");
    const json = html.slice(html.indexOf("const DATA=") + 11, html.indexOf(", G={"));
    const mock = JSON.parse(json) as Record<
      "full" | "unknown",
      {
        pts: { id: string; lon: number; house?: number; retro: boolean }[];
        asp: { a: string; b: string; t: string; orb: number }[];
      }
    >;
    const short = {
      con: "conjunction",
      opp: "opposition",
      tri: "trine",
      sqr: "square",
      sex: "sextile",
    };
    for (const [key, time] of [
      ["full", "14:30"],
      ["unknown", null],
    ] as const) {
      const c = chart(input(SOFIA, "1990-03-15", time));
      for (const p of mock[key].pts) {
        const mine = c.points.find((x) => x.id === p.id)!;
        expect(separation(mine.lon, p.lon), p.id).toBeLessThan(0.01);
        expect(mine.retrograde, p.id).toBe(p.retro);
        expect(mine.house, p.id).toBe(p.house ?? null);
      }
      expect(c.aspects.map((x) => `${x.a} ${x.type} ${x.b}`)).toEqual(
        mock[key].asp.map((x) => `${x.a} ${short[x.t as keyof typeof short]} ${x.b}`),
      );
    }
  });
});

describe("local time", () => {
  it("reports both instants of a repeated hour and honours the choice", () => {
    const repeated = input(SOFIA, "1979-10-01", "00:30");
    const result = error(repeated);
    expect(result).toMatchObject({
      code: "ambiguous_time",
      options: [
        {
          fold: "earlier",
          utc: "1979-09-30T21:30:00.000Z",
          offsetSeconds: 10800,
          summerTime: true,
        },
        { fold: "later", utc: "1979-09-30T22:30:00.000Z", offsetSeconds: 7200, summerTime: false },
      ],
    });
    expect(chart({ ...repeated, fold: "earlier" }).utc).toBe("1979-09-30T21:30:00.000Z");
    expect(chart({ ...repeated, fold: "later" }).utc).toBe("1979-09-30T22:30:00.000Z");
  });

  it("rejects an hour the clock skipped", () => {
    expect(error(input(SOFIA, "1990-03-25", "02:30"))).toEqual({ code: "nonexistent_time" });
    expect(error(input(SOFIA, "1990-03-25", "01:59"))).toBeNull();
    expect(error(input(SOFIA, "1990-03-25", "03:00"))).toBeNull();
  });

  it("rejects days that are not in the calendar", () => {
    for (const day of ["2001-02-31", "2001-02-29", "1900-02-29", "2001-13-01", "2001-04-00"])
      expect(error(input(SOFIA, day, "12:00")), day).toEqual({ code: "invalid_date" });
    expect(error(input(SOFIA, "2000-02-29", "12:00"))).toBeNull();
  });

  it("names the field that is malformed", () => {
    const good = input(SOFIA, "1990-03-15", "14:30");
    const bad = (more: Partial<ChartInput>) => error({ ...good, ...more });
    expect(bad({ date: "15.03.1990" })).toEqual({ code: "invalid_input", field: "date" });
    expect(bad({ time: "24:00" })).toEqual({ code: "invalid_input", field: "time" });
    expect(bad({ lat: 91 })).toEqual({ code: "invalid_input", field: "lat" });
    expect(bad({ lon: Number.NaN })).toEqual({ code: "invalid_input", field: "lon" });
    expect(bad({ timeZone: "Europe/Atlantis" })).toEqual({
      code: "invalid_input",
      field: "timeZone",
    });
  });
});

describe("houses", () => {
  it.each([67, 78, -72])("keeps ASC east of MC all day at latitude %i", (lat) => {
    for (let minutes = 0; minutes < 24 * 60; minutes += 10) {
      const time = `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
      const c = chart(input({ lat, lon: 20, timeZone: "UTC" }, "2000-06-15", time));
      expect(norm(c.asc!.lon - c.mc!.lon), time).toBeLessThan(180);
      expect(c.houseSystem.used).toBe("whole_sign");
    }
  });

  it("puts every Placidus cusp at its share of the semi-arc", () => {
    const rad = Math.PI / 180;
    for (const lat of [-55, -33.87, 0, 42.7, 60, 66]) {
      for (let hour = 0; hour < 24; hour++) {
        const { ramc, obliquity } = skyFrame(Date.UTC(1990, 2, 15, hour), 23.3);
        const { asc, mc } = angles(ramc, obliquity, lat);
        const cusps = placidus(ramc, obliquity, lat, asc, mc);
        expect(cusps, `${lat} ${hour}`).not.toBeNull();
        const meridianShare = (lon: number, fromLower: boolean) => {
          const ra =
            Math.atan2(Math.sin(lon * rad) * Math.cos(obliquity * rad), Math.cos(lon * rad)) / rad;
          const declination = Math.asin(Math.sin(obliquity * rad) * Math.sin(lon * rad));
          const halfDay = Math.acos(-Math.tan(lat * rad) * Math.tan(declination)) / rad;
          return fromLower ? norm(ramc + 180 - ra) / (180 - halfDay) : norm(ra - ramc) / halfDay;
        };
        expect(meridianShare(cusps![10]!, false)).toBeCloseTo(1 / 3, 6);
        expect(meridianShare(cusps![11]!, false)).toBeCloseTo(2 / 3, 6);
        expect(meridianShare(cusps![0]!, false)).toBeCloseTo(1, 6);
        expect(meridianShare(cusps![1]!, true)).toBeCloseTo(2 / 3, 6);
        expect(meridianShare(cusps![2]!, true)).toBeCloseTo(1 / 3, 6);
      }
    }
  });

  it("uses whole signs on request, without a warning", () => {
    const c = chart(input(SOFIA, "1990-03-15", "14:30", { houseSystem: "whole_sign" }));
    expect(c.houseSystem).toEqual({ requested: "whole_sign", used: "whole_sign" });
    expect(c.cusps).toEqual([120, 150, 180, 210, 240, 270, 300, 330, 0, 30, 60, 90]);
    expect(c.points.find((p) => p.id === "Sun")!.house).toBe(8);
    expect(c.mc!.house).toBe(9);
    expect(c.warnings).toEqual([]);
  });
});

describe("aspects", () => {
  it("applies the agreed orbs", () => {
    expect([
      maxOrb("conjunction", "Mars", "Venus"),
      maxOrb("opposition", "Sun", "Mars"),
      maxOrb("conjunction", "Sun", "ASC"),
    ]).toEqual([8, 9, 4]);
    expect([
      maxOrb("trine", "Mars", "Venus"),
      maxOrb("square", "Moon", "Mars"),
      maxOrb("square", "Moon", "Node"),
    ]).toEqual([7, 8, 3.5]);
    expect([
      maxOrb("sextile", "Mars", "Venus"),
      maxOrb("sextile", "Moon", "Sun"),
      maxOrb("sextile", "Mars", "MC"),
    ]).toEqual([5, 6, 2.5]);
  });
});

describe("unknown birth time", () => {
  it("leaves out everything that needs the hour", () => {
    const c = chart(input(SOFIA, "1990-03-15", null));
    expect(c.utc).toBe("1990-03-15T10:00:00.000Z");
    expect([c.asc, c.mc, c.cusps, c.houseSystem.used]).toEqual([null, null, null, null]);
    expect(c.points.every((p) => p.house === null)).toBe(true);
    expect(c.warnings).toEqual(["time_unknown"]);
  });

  it("shows both signs on a day when the Moon changes sign", () => {
    // The Moon leaves Scorpio for Sagittarius on 17 March 1990.
    const c = chart(input(SOFIA, "1990-03-17", null));
    const moon = c.points.find((p) => p.id === "Moon")!;
    expect(moon.signChange).toEqual([7, 8]);
    expect(lonOf(chart(input(SOFIA, "1990-03-17", "00:00")), "Moon")).toBeCloseTo(
      moon.dayRange!.start,
      6,
    );
    expect(lonOf(chart(input(SOFIA, "1990-03-17", "23:59")), "Moon")).toBeCloseTo(
      moon.dayRange!.end,
      1,
    );
    expect(c.warnings).toContain("sign_changes_during_day");
  });

  it("keeps only aspects that hold from the first to the last moment of the day", () => {
    for (const date of ["1990-03-15", "1990-03-17", "1979-10-01", "2004-11-02"]) {
      const held = chart(input(SOFIA, date, null)).aspects;
      for (let hour = 0; hour < 24; hour++) {
        const value = input(SOFIA, date, `${String(hour).padStart(2, "0")}:00`, { fold: "later" });
        const now = new Set(chart(value).aspects.map((x) => `${x.a} ${x.type} ${x.b}`));
        for (const x of held) expect(now, `${date} ${hour}`).toContain(`${x.a} ${x.type} ${x.b}`);
      }
    }
    const noon = chart(input(SOFIA, "1990-03-15", "12:00")).aspects.map((x) => `${x.a} ${x.b}`);
    const allDay = chart(input(SOFIA, "1990-03-15", null)).aspects.map((x) => `${x.a} ${x.b}`);
    expect(noon).toContain("Moon Uranus");
    expect(allDay).not.toContain("Moon Uranus");
  });

  it("uses the real ends of days with a clock change, and refuses a day that never happened", () => {
    const ends = (year: number, month: number, day: number, zone = "Europe/Sofia") => {
      const bounds = dayBounds(zone, { year, month, day })!;
      return [bounds.first, bounds.last].map((utc) => new Date(utc).toISOString().slice(0, 19));
    };
    // 25 hours: 00:00 comes twice.
    expect(ends(1979, 10, 1)).toEqual(["1979-09-30T21:00:00", "1979-10-01T21:59:59"]);
    // 23 hours.
    expect(ends(1990, 3, 25)).toEqual(["1990-03-24T22:00:00", "1990-03-25T20:59:59"]);
    // Midnight itself is skipped, so the day starts at 01:00.
    expect(ends(2018, 11, 4, "America/Sao_Paulo")[0]).toBe("2018-11-04T03:00:00");
    const apia = { lat: -13.83, lon: -171.77, timeZone: "Pacific/Apia" };
    expect(error(input(apia, "2011-12-30", null))).toEqual({ code: "nonexistent_time" });
  });
});

describe("Moon transit", () => {
  it("matches the transit shown in the mock for 14 December 2026", () => {
    const transit = moonTransit(
      chart(input(SOFIA, "1990-03-15", "14:30")),
      "2026-12-14",
      "Europe/Sofia",
    )!;
    expect(transit.lon).toBeCloseTo(320.697, 2);
    expect([transit.sign, transit.house]).toEqual([10, 7]);
    expect(transit.aspect).toMatchObject({ to: "Pluto", type: "square" });
    expect(transit.aspect!.orb).toBeCloseTo(3.08, 2);
  });

  it("never reports an aspect wider than 4°, nor a house without a birth time", () => {
    const natal = chart(input(SOFIA, "1990-03-15", null));
    for (let day = 1; day <= 28; day++) {
      const transit = moonTransit(
        natal,
        `2026-02-${String(day).padStart(2, "0")}`,
        "Europe/Sofia",
      )!;
      expect(transit.house).toBeNull();
      if (transit.aspect) expect(transit.aspect.orb).toBeLessThanOrEqual(4);
    }
  });
});
