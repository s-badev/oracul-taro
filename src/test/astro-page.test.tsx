import { readFileSync } from "node:fs";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { wheelShapes, shareShapes } from "@/components/astro/shapes";
import { PLANET_GLYPHS, SIGN_GLYPHS } from "@/data/astro-glyphs";
import { ASPECT_READINGS, SIGN_READINGS } from "@/data/astro-readings";
import type { Chart } from "@/lib/astro";
import { arcanaOf, linksOf } from "@/lib/astro-reading";
import { exactPlace, readPlaces, searchPlaces } from "@/lib/astro-places";
import {
  ASPECT_NAMES,
  POINT_NAMES,
  SIGN_NAMES,
  cardOfSign,
  chartFor,
  formatOffset,
  inName,
  readDate,
  readTime,
  withName,
} from "@/lib/astro-view";
import { Route } from "@/routes/astrologia";

vi.mock("@tanstack/react-router", async (original) => ({
  ...(await original<typeof import("@tanstack/react-router")>()),
  Link: ({
    children,
    to,
    params,
  }: {
    children: React.ReactNode;
    to: string;
    params: { slug: string };
  }) => <a href={to.replace("$slug", params.slug)}>{children}</a>,
}));

// jsdom has neither canvas nor web fonts; the real picture is checked in a browser.
vi.mock("@/components/astro/share-image", () => ({
  renderShareImage: async () => new File([""], "share.png", { type: "image/png" }),
}));

// The atlas repeats the texts of the page twice; it has its own tests in astro-atlas.test.tsx.
vi.mock("@/components/astro/Atlas", () => ({ Atlas: () => null }));

const file = (name: string) => JSON.parse(readFileSync(`public/geo/${name}.json`, "utf8"));
const BG = file("bg");
const WORLD = file("world");
const STARS = JSON.parse(readFileSync("public/sky/stars.json", "utf8"));
const entries = [...readPlaces(BG), ...readPlaces(WORLD)];
const PENDING = "Прочитът за тази позиция още се пише.";
const INTRO = [
  "Трите опорни точки",
  "Дванайсетте знака и техните аркани",
  "Фазите на Луната",
  "Какво ще получиш",
];
const UNCERTAIN = /Без час не може да се каже кой/;
const SOFIA = { name: "София", region: "", lat: 42.6975, lon: 23.3242, timeZone: "Europe/Sofia" };
function sofiaChart(date: string, time: string | null): Chart {
  const { result } = chartFor(SOFIA, { date, time, houseSystem: "placidus" });
  if (!result.ok) throw new Error(result.error.code);
  return result.chart;
}

let scrolled: string[] = [];
let fetched: string[] = [];
beforeEach(() => {
  // jsdom has no layout, hence no scrolling.
  scrolled = [];
  Element.prototype.scrollIntoView = function () {
    scrolled.push(this.id);
  };
  fetched = [];
  vi.stubGlobal("fetch", async (url: string) => {
    fetched.push(url);
    return {
      ok: true,
      json: async () => (url.includes("stars") ? STARS : url.includes("bg") ? BG : WORLD),
    };
  });
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const Page = Route.options.component!;
const field = (label: string) => screen.getByLabelText(label) as HTMLInputElement;
const type = (label: string, value: string) =>
  fireEvent.change(field(label), { target: { value } });
const sheets = () => screen.getAllByText(/^Лист I/).map((kicker) => kicker.textContent);
const submit = () => fireEvent.click(screen.getByRole("button", { name: "Изчисли картата" }));
const unknown = () => screen.getByLabelText("Не знам часа на раждане");
/** Fills the empty form and waits for the chart. */
async function draw(date: string, time: string | null, place = "София") {
  render(<Page />);
  type("Дата на раждане", date);
  if (time) type("Час", time);
  else fireEvent.click(unknown());
  type("Град или село", place);
  submit();
  await screen.findByRole("heading", { name: "Картата на небето" });
}

describe("place lists", () => {
  it("covers Bulgaria in Cyrillic and the world with usable coordinates and zones", () => {
    expect(BG.places.length).toBeGreaterThan(5250);
    expect(WORLD.places.length).toBeGreaterThan(30000);
    for (const [name] of BG.places) expect(name).toMatch(/^[А-Я][А-Яа-я .'-]+$/);
    for (const zone of [...BG.zones, ...WORLD.zones])
      expect(() => new Intl.DateTimeFormat("en", { timeZone: zone })).not.toThrow();
    for (const { place } of entries) {
      expect(Math.abs(place.lat)).toBeLessThanOrEqual(90);
      expect(Math.abs(place.lon)).toBeLessThanOrEqual(180);
    }
  });

  it("finds places by Cyrillic, Latin and former names", () => {
    const first = (query: string) => searchPlaces(entries, query)[0];
    expect(first("велико търново")).toMatchObject({ name: "Велико Търново" });
    expect(first("sofia")).toMatchObject({ name: "София", timeZone: "Europe/Sofia" });
    expect(first("Толбухин")).toMatchObject({ name: "Добрич" });
    expect(first("Лондон")).toMatchObject({ region: "Великобритания", timeZone: "Europe/London" });
    expect(searchPlaces(entries, "Ново село").length).toBeGreaterThan(5);
    expect(exactPlace(entries, "Ново село")).toBeNull();
    expect(exactPlace(entries, "Пловдив")).toMatchObject({ name: "Пловдив" });
  });

  it("ignores „село“ and „град“ before a name, but not inside it", () => {
    const names = (query: string) => searchPlaces(entries, query).map(({ name }) => name);
    for (const query of [
      "с. Арбанаси",
      "с.Арбанаси",
      "с Арбанаси",
      "село Арбанаси",
      "С. АРБАНАСИ",
    ]) {
      expect(names(query)[0]).toBe("Арбанаси");
      expect(exactPlace(entries, query)).toMatchObject({ region: "обл. Велико Търново" });
    }
    for (const query of ["гр. Варна", "гр.Варна", "гр Варна", "град Варна", "Град варна"])
      expect(exactPlace(entries, query)).toMatchObject({ name: "Варна", region: "обл. Варна" });
    expect(new Set(names("Градец").slice(0, 3))).toEqual(new Set(["Градец"]));
    for (const query of ["с. Градец", "гр. Градец"]) expect(names(query)).toEqual(names("Градец"));
    for (const name of ["Градище", "Селановци", "Сопот", "Ново село"])
      expect(names(name)[0]).toBe(name);
    // The bare word is still a search of its own.
    expect(names("град")[0]).toMatch(/^Град/);
    expect(names("с").length).toBe(10);
  });

  it("lists no two Bulgarian places that look the same", () => {
    const seen = readPlaces(BG).map(({ place }) => `${place.name}, ${place.region}`.toLowerCase());
    expect(seen.filter((text, i) => seen.indexOf(text) !== i)).toEqual([]);

    const regions = (name: string) =>
      searchPlaces(entries, name)
        .filter((place) => place.name === name)
        .map(({ region }) => region);
    // 5.5 km apart: one place. 32 km apart: two places, told apart by a neighbouring village.
    expect(regions("Костенец")).toEqual(["Софийска област"]);
    expect(regions("Извор")).toContain("край Храбрино, общ. Родопи, обл. Пловдив");
    expect(regions("Извор")).toContain("край Леново, общ. Родопи, обл. Пловдив");
    // Two records of Aheloy are 170 m apart; the one with a population stays.
    expect(searchPlaces(entries, "Ахелой")).toMatchObject([{ lat: 42.6499, lon: 27.6484 }]);
    // GeoNames calls this village by the name of the town next to it.
    expect(regions("Димовци")).toContain("обл. Стара Загора");
  });

  it("spells the corrected villages right and still finds Гюешево by its GeoNames spelling", () => {
    const names = readPlaces(BG).map(({ place }) => place.name);
    for (const name of ["Минерални бани", "Нареченски бани", "Старозагорски бани"])
      expect(names.filter((other) => other.toLowerCase() === name.toLowerCase())).toEqual([name]);
    expect(names.filter((name) => /^широка лъка$/i.test(name))).toEqual([
      "Широка лъка",
      "Широка лъка",
    ]);
    expect(names).not.toContain("Гюшево");
    for (const query of ["Гюешево", "с. Гюешево", "Гюшево"])
      expect(searchPlaces(entries, query)).toMatchObject([
        { name: "Гюешево", region: "обл. Кюстендил" },
      ]);
  });

  it("has no GeoNames remarks in the names", () => {
    expect(JSON.stringify([BG.places, WORLD.places])).not.toMatch(/DUPLICATE|https?:/i);
    expect(searchPlaces(entries, "Redford")).toMatchObject([{ name: "Redford", region: "САЩ" }]);
  });
});

describe("reading the form", () => {
  it("accepts the usual ways to write a date and an hour", () => {
    expect(["15.03.1990", "15.3.1990", "15/03/1990", "15031990"].map(readDate)).toEqual(
      Array(4).fill("1990-03-15"),
    );
    expect(["абв", "15.03.90", "1990-03-15"].map(readDate)).toEqual([null, null, null]);
    expect(["14:30", "14.30", "1430", "9:05"].map(readTime)).toEqual([
      "14:30",
      "14:30",
      "14:30",
      "09:05",
    ]);
    expect(["24:00", "12:60", ""].map(readTime)).toEqual([null, null, null]);
  });

  it("prints offsets that are not whole hours", () => {
    expect([7200, -12600, 7016].map(formatOffset)).toEqual(["UTC+2", "UTC−3:30", "UTC+1:56:56"]);
  });
});

describe("readings", () => {
  const signTexts = Object.values(SIGN_READINGS).flat();
  // The Moon texts were approved before these rules.
  const strict = ["Sun", "ASC", "Mercury", "Venus", "Mars"] as const;

  it("has one distinct text for every sign and approved aspect", () => {
    for (const texts of Object.values(SIGN_READINGS)) expect(texts).toHaveLength(12);
    expect(ASPECT_READINGS).toHaveLength(8);
    const all = [...signTexts, ...ASPECT_READINGS.map(({ text }) => text)];
    expect(new Set(all).size).toBe(80);
    for (const text of signTexts) expect(text.split(/(?<=[.!?])\s/)).toHaveLength(3);
  });

  it("keeps houses, gendered forms and forbidden claims out of the texts", () => {
    const banned =
      /(?<!\p{L})(дом|асцендент|роден|готов|сам(?!о|ата)|свикнал|здрав|болест|пари|богат|детств|дете|минало|ще(?!\p{L}))/iu;
    for (const id of strict) {
      for (const text of SIGN_READINGS[id]) expect(text).not.toMatch(banned);
      // No two of them open with the same word.
      expect(new Set(SIGN_READINGS[id].map((text) => text.split(" ")[0])).size).toBe(12);
    }
  });

  it("matches the list kept for review", () => {
    const listed = readFileSync("docs/astro/text-samples.md", "utf8")
      .split(/\r?\n### \d+\. /)
      .slice(1)
      .map((entry) => entry.split(/\r?\n/).filter(Boolean).slice(0, 2).join(": "));
    const signs = (id: keyof typeof SIGN_READINGS) =>
      SIGN_READINGS[id].map((text, i) => `${POINT_NAMES[id]} ${inName(SIGN_NAMES[i]!)}: ${text}`);
    const aspects = ASPECT_READINGS.map(
      ({ a, type, b, text }) =>
        `${POINT_NAMES[a]} ${inName(ASPECT_NAMES[type])} ${withName(POINT_NAMES[b])}: ${text}`,
    );
    expect(listed).toEqual([
      ...signs("Moon"),
      ...aspects,
      ...(["Sun", "ASC", "Mercury", "Venus", "Mars"] as const).flatMap(signs),
    ]);
  });

  it("links the three tightest aspects that have a text", () => {
    const links = (date: string, time: string | null) =>
      linksOf(sofiaChart(date, time)).map(({ title }) => title);
    // This chart holds a fourth one, the Sun with Mercury, but its orb is the widest.
    const chart = sofiaChart("1995-04-08", "12:00");
    expect(chart.aspects).toContainEqual(
      expect.objectContaining({ a: "Sun", b: "Mercury", type: "conjunction" }),
    );
    expect(links("1995-04-08", "12:00")).toEqual([
      "Слънце в квадратура с Луна",
      "Юпитер в тригон със Слънце",
      "Слънце в тригон с Марс",
    ]);
    expect(links("1990-03-17", null)).toEqual([
      "Меркурий в секстил със Сатурн",
      "Слънце в съвпад с Меркурий",
    ]);
    expect(links("1970-05-21", null)).toEqual([]);
  });
});

describe("drawing", () => {
  const charts = Array.from({ length: 120 }, (_, i) => {
    const date = new Date(Date.UTC(1950, i * 7, 1 + (i % 27))).toISOString().slice(0, 10);
    return sofiaChart(date, "12:00");
  });

  it.each([false, true])("never draws two planets over each other (narrow: %s)", (small) => {
    const least = 2 * 228 * Math.sin(((small ? 10.9 : 8.9) / 2) * (Math.PI / 180));
    for (const chart of charts) {
      const { planets } = wheelShapes(chart, { small });
      for (const a of planets)
        for (const b of planets)
          if (a.id < b.id)
            expect(
              Math.hypot(a.x - b.x, a.y - b.y),
              `${chart.utc} ${a.id} ${b.id}`,
            ).toBeGreaterThan(least);
    }
  });

  it.each([
    ["all three signs", "1990-03-15", "14:30", ["Риби", "Скорпион", "Лъв"], [11, 7, 4]],
    ["two signs without an hour", "1990-03-15", null, ["Риби", "Скорпион"], [11, 7]],
    [
      "both signs of a day on which the Moon changes",
      "1990-03-17",
      null,
      ["Риби", "Скорпион или Стрелец"],
      [11, 7, 8],
    ],
  ])("puts only %s on the share picture", (_, date, time, names, signs) => {
    const shapes = shareShapes(sofiaChart(date, time));
    expect(shapes.flatMap((shape) => (shape.kind === "text" ? [shape.text] : []))).toEqual([
      "ОРАКУЛ",
      "моето небе при раждането",
      ...names.flatMap((name, i) => [["Слънце", "Луна", "Асцендент"][i], name]),
      "oracul-taro.lovable.app",
    ]);
    expect(shapes.flatMap((shape) => (shape.kind === "glyph" ? [shape.glyph] : []))).toEqual(
      signs.map((sign) => SIGN_GLYPHS[sign]),
    );
    expect(shapes.some(({ kind }) => kind === "circle")).toBe(false);
  });

  it("keeps the notice the symbol outlines are licensed under", () => {
    const notice = readFileSync("public/licenses/dejavu-fonts.txt", "utf8");
    expect(notice).toContain("Copyright (c) 2003 by Bitstream, Inc. All Rights Reserved.");
    expect(notice).toContain("Copyright (c) 2006 by Tavmjong Bah. All Rights Reserved.");
    expect(notice.match(/Permission is hereby granted, free of charge/g)).toHaveLength(2);
    expect(Object.keys(PLANET_GLYPHS)).toHaveLength(11);
  });

  it("shows one card once, with every point that leads to it", () => {
    const names = (date: string, time: string | null) =>
      arcanaOf(sofiaChart(date, time)).map(({ card, from }) => [card.name, ...from]);
    expect(names("1995-04-08", "12:00")).toEqual([
      ["Императорът", "Слънце в Овен"],
      ["Колесницата", "Луна в Рак", "Асцендент в Рак"],
    ]);
    // New moon at sunrise: the Sun, the Moon and the ascendant share one sign.
    expect(names("1990-04-25", "06:30")).toEqual([
      ["Йерофантът", "Слънце в Телец", "Луна в Телец", "Асцендент в Телец"],
    ]);
  });

  it("has a tarot card for every sign", () => {
    expect(new Set(Array.from({ length: 12 }, (_, i) => cardOfSign(i).slug)).size).toBe(12);
  });
});

describe("/astrologia", () => {
  it("opens with an empty form and an introduction, but nothing about any chart", () => {
    const { container } = render(<Page />);
    for (const label of ["Дата на раждане", "Час", "Град или село"])
      expect(field(label).value).toBe("");
    expect(field("Дата на раждане").placeholder).toBe("ДД.ММ.ГГГГ");
    expect(field("Час").placeholder).toBe("ЧЧ:ММ");
    expect(field("Домове").value).toBe("placidus");
    expect(unknown()).not.toBeChecked();
    expect(screen.getAllByRole("heading", { level: 2 }).map((title) => title.textContent)).toEqual(
      INTRO,
    );
    expect(document.getElementById("astro-result")).toBeNull();
    expect(screen.getAllByRole("button").map((button) => button.textContent)).toEqual([
      "Какво е това?",
      "Изчисли картата",
    ]);
    expect(screen.getByText(/повод за самонаблюдение, не прогноза/)).toBeInTheDocument();
    expect(container.querySelector("table")).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
    // Nothing is loaded before it is needed.
    expect(fetched).toEqual([]);
  });

  it("leads from every sign to its card, and loads the pictures only when they are near", () => {
    const { container } = render(<Page />);
    const signs = [...container.querySelectorAll(".astro-signs a")];
    expect(
      signs.map((sign) => [sign.querySelector("b")!.textContent, sign.getAttribute("href")]),
    ).toEqual(SIGN_NAMES.map((name, i) => [name, `/taro/${cardOfSign(i).slug}`]));
    expect(signs[7]!.textContent).toContain("Вода · Смъртта");
    for (const picture of container.querySelectorAll(".astro-before img"))
      expect(picture).toHaveAttribute("loading", "lazy");
  });

  it("scrolls to the result from the first chart on, but not when only the hour is dropped", async () => {
    await draw("15.03.1990", "14:30");
    // Effects run a moment after the result is on the page.
    await waitFor(() => expect(scrolled).toEqual(["astro-result"]));
    expect(fetched.filter((url) => url.includes("stars"))).toHaveLength(1);
    fireEvent.click(unknown());
    await screen.findByText("Асцендент: неизвестен");
    expect(scrolled).toEqual(["astro-result"]);
    submit();
    await waitFor(() => expect(scrolled).toEqual(["astro-result", "astro-result"]));
  });

  it("gives the introduction way to the first chart, and keeps it away", async () => {
    await draw("15.03.1990", "14:30");
    const gone = () => {
      expect(document.querySelector(".astro-before")).toBeNull();
      for (const title of INTRO) expect(screen.queryByRole("heading", { name: title })).toBeNull();
    };
    gone();
    fireEvent.click(unknown());
    await screen.findByText("Асцендент: неизвестен");
    gone();
  });

  it("treats 15.03.1990, 14:30, София like any other chart", async () => {
    await draw("15.03.1990", "14:30");
    expect(document.body.textContent).not.toMatch(/пример/i);
    expect(sheets()).toEqual(["Лист I", "Лист II · докосни планета", "Лист III"]);
    const summary = document.getElementById("astro-result")!;
    for (const [id, sign] of [
      ["Sun", 11],
      ["Moon", 7],
      ["ASC", 4],
    ] as const)
      expect(within(summary).getByText(SIGN_READINGS[id][sign]!)).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Връзки в картата" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Твоите три аркана" })).toBeInTheDocument();
    expect(screen.getByText(/не буквална смърт/)).toBeInTheDocument();
    expect(screen.queryByText(PENDING)).toBeNull();
  });

  it("reads a chart with the shared texts", async () => {
    await draw("15.07.1985", "08:00");
    expect(screen.getByRole("heading", { name: "Слънце в Рак" })).toBeInTheDocument();

    const { points, asc } = sofiaChart("1985-07-15", "08:00");
    const texts = {
      Sun: SIGN_READINGS.Sun[points[0]!.sign]!,
      Moon: SIGN_READINGS.Moon[points[1]!.sign]!,
      ASC: SIGN_READINGS.ASC[asc!.sign]!,
    };
    const summary = document.getElementById("astro-result")!;
    const note = document.getElementById("astro-note")!;
    for (const [id, name] of [
      ["Sun", /^Слънце в/],
      ["Moon", /^Луна в/],
      ["ASC", /^Асцендент в/],
    ] as const) {
      expect(within(summary).getByText(texts[id])).toBeInTheDocument();
      fireEvent.click(within(document.getElementById("astro-wheel")!).getByLabelText(name));
      expect(within(note).getByText(texts[id])).toBeInTheDocument();
      expect(within(note).getByRole("heading", { name })).toBeInTheDocument();
    }
    for (const [id, name, i] of [
      ["Mercury", /^Меркурий в/, 2],
      ["Venus", /^Венера в/, 3],
      ["Mars", /^Марс в/, 4],
    ] as const) {
      fireEvent.click(screen.getByLabelText(name));
      expect(within(note).getByText(SIGN_READINGS[id][points[i]!.sign]!)).toBeInTheDocument();
    }
    fireEvent.click(screen.getByLabelText(/^Юпитер в/));
    expect(within(note).getByText(PENDING)).toBeInTheDocument();
    expect(screen.getAllByText(PENDING)).toHaveLength(1);
  });

  it("shows the links of another chart on sheet III, and no sheet when there are none", async () => {
    await draw("08.04.1995", "12:00");
    const heading = await screen.findByRole("heading", { name: "Връзки в картата" });
    const titles = within(heading.closest("section")!).getAllByRole("heading", { level: 3 });
    expect(titles.map((title) => title.textContent)).toEqual([
      "Слънце в квадратура с Луна",
      "Юпитер в тригон със Слънце",
      "Слънце в тригон с Марс",
    ]);
    expect(sheets()).toEqual(["Лист I", "Лист II · докосни планета", "Лист III"]);
    // The Moon and the ascendant are both in Cancer.
    const arcana = screen.getByRole("heading", { name: "Твоите два аркана" }).closest("section")!;
    expect(within(arcana).getAllByText("Колесницата")).toHaveLength(1);
    expect(within(arcana).getByText("Луна в Рак")).toBeInTheDocument();
    expect(within(arcana).getByText("Асцендент в Рак")).toBeInTheDocument();

    fireEvent.click(unknown());
    type("Дата на раждане", "21.05.1970");
    submit();
    await screen.findByRole("heading", { name: "Твоите четири аркана" });
    expect(screen.queryByRole("heading", { name: "Връзки в картата" })).toBeNull();
    expect(sheets()).toEqual(["Лист I", "Лист II · докосни планета"]);
  });

  it("explains bad dates and hours, and asks which of two repeated hours is meant", async () => {
    render(<Page />);
    submit();
    expect(await screen.findByRole("alert")).toHaveTextContent("Напиши датата като ДД.ММ.ГГГГ");
    type("Дата на раждане", "31.02.2001");
    submit();
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("Напиши часа"));
    type("Час", "14:30");
    submit();
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("Избери град"));
    type("Град или село", "София");
    submit();
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("Такава дата няма"));
    expect(screen.queryByRole("heading", { name: "Картата на небето" })).toBeNull();
    type("Дата на раждане", "25.03.1990");
    type("Час", "02:30");
    submit();
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("не съществува"));
    type("Дата на раждане", "01.10.1979");
    type("Час", "00:30");
    submit();
    fireEvent.click(await screen.findByRole("button", { name: "Вторият (UTC+2, зимно време)" }));
    expect(await screen.findByText(/= 22:30 UTC на 30\.09\.1979/)).toBeInTheDocument();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("drops the ascendant and houses at once when the hour is unknown, and brings them back", async () => {
    await draw("15.03.1990", "14:30");
    fireEvent.click(unknown());
    expect(await screen.findByText("Асцендент: неизвестен")).toBeInTheDocument();
    expect(screen.queryByRole("columnheader", { name: "Дом" })).toBeNull();
    expect(field("Час").value).toBe("неизвестен");
    fireEvent.click(unknown());
    expect(await screen.findByRole("heading", { name: "Асцендент в Лъв" })).toBeInTheDocument();
    expect(field("Час").value).toBe("14:30");
  });

  it("takes an unknown hour before the first chart, and waits for one when it is unchecked", async () => {
    render(<Page />);
    fireEvent.click(unknown());
    expect(field("Час").value).toBe("неизвестен");
    expect(screen.queryByRole("alert")).toBeNull();
    expect(document.getElementById("astro-result")).toBeNull();
    type("Дата на раждане", "15.03.1990");
    type("Град или село", "София");
    submit();
    expect(await screen.findByText("Асцендент: неизвестен")).toBeInTheDocument();
    expect(fetched.filter((url) => url.includes("stars"))).toEqual([]);

    fireEvent.click(unknown());
    expect(field("Час").value).toBe("");
    expect(screen.queryByRole("alert")).toBeNull();
    type("Час", "14:30");
    submit();
    expect(await screen.findByRole("heading", { name: "Асцендент в Лъв" })).toBeInTheDocument();
  });

  it("gives a chart without an hour only texts that need no houses or ascendant", async () => {
    await draw("15.03.1990", "14:30");
    fireEvent.click(screen.getByRole("button", { name: /^Асцендент в Лъв/ }));
    const note = document.getElementById("astro-note")!;
    expect(within(note).getByText(SIGN_READINGS.ASC[4]!)).toBeInTheDocument();
    fireEvent.click(unknown());
    await screen.findByText("Асцендент: неизвестен");
    for (const text of SIGN_READINGS.ASC) expect(document.body.textContent).not.toContain(text);
    expect(screen.queryByRole("button", { name: /^Асцендент/ })).toBeNull();
    // The picked ascendant is gone, so the panel goes back to the Moon.
    expect(within(note).getByText(SIGN_READINGS.Moon[7]!)).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Връзки в картата" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Твоите два аркана" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /^Плутон в/ }));
    expect(within(note).getByText(PENDING)).toBeInTheDocument();
    expect(screen.getByText(/само знаците на Слънцето и Луната/)).toBeInTheDocument();
  });

  it("gives no text for a sign that changes during a day without an hour", async () => {
    await draw("17.03.1990", null);
    await screen.findAllByRole("heading", { name: "Луна в Скорпион или Стрелец" });
    for (const text of SIGN_READINGS.Moon) expect(document.body.textContent).not.toContain(text);
    expect(screen.getByText(UNCERTAIN)).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Твоите три аркана" })).toBeInTheDocument();
  });

  it("lets the keyboard pick a city and a planet", async () => {
    await draw("15.03.1990", "14:30");
    const city = field("Град или село");
    fireEvent.focus(city);
    fireEvent.change(city, { target: { value: "пловд" } });
    const list = await screen.findByRole("listbox");
    await within(list).findAllByRole("option");
    fireEvent.keyDown(city, { key: "Enter" });
    expect(city.value).toBe("Пловдив");
    fireEvent.keyDown(screen.getByRole("button", { name: /^Сатурн в/ }), { key: "Enter" });
    expect(screen.getByRole("heading", { name: "Сатурн в Козирог" })).toBeInTheDocument();
  });

  it("draws the chart of a village typed with „с.“ and never picked from the list", async () => {
    render(<Page />);
    type("Дата на раждане", "15.03.1990");
    type("Час", "14:30");
    type("Град или село", "няма такова");
    submit();
    expect(await screen.findByText("Избери град или село от списъка.")).toBeInTheDocument();
    type("Град или село", "с. Арбанаси");
    submit();
    expect(await screen.findByText(/^14:30 местно в Арбанаси/)).toBeInTheDocument();
    expect(field("Град или село").value).toBe("Арбанаси");
    expect(screen.getByRole("heading", { name: "Небето над Арбанаси" })).toBeInTheDocument();
  });

  it("keeps birth data out of anything a plain form submission would send", () => {
    const { container } = render(<Page />);
    expect(container.querySelectorAll("form [name]")).toHaveLength(0);
  });
});
