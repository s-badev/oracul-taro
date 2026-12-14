import { readFileSync } from "node:fs";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { wheelShapes, shareShapes } from "@/components/astro/shapes";
import { EXAMPLE_PLANETS, EXAMPLE_THEMES } from "@/data/astro-example";
import { PLANET_IDS } from "@/lib/astro";
import { exactPlace, readPlaces, searchPlaces } from "@/lib/astro-places";
import { cardOfSign, chartFor, formatOffset, readDate, readTime } from "@/lib/astro-view";
import { Route } from "@/routes/astrologia";

vi.mock("@tanstack/react-router", async (original) => ({
  ...(await original<typeof import("@tanstack/react-router")>()),
  Link: ({ children }: { children: React.ReactNode }) => <a href="/taro">{children}</a>,
}));

// jsdom has neither canvas nor web fonts; the real picture is checked in a browser.
vi.mock("@/components/astro/share-image", () => ({
  renderShareImage: async () => new File([""], "share.png", { type: "image/png" }),
}));

const file = (name: string) => JSON.parse(readFileSync(`public/geo/${name}.json`, "utf8"));
const BG = file("bg");
const WORLD = file("world");
const entries = [...readPlaces(BG), ...readPlaces(WORLD)];
const PENDING = "Прочитът за тази карта още се пише.";

beforeEach(() => {
  // jsdom has no layout, hence no scrolling.
  Element.prototype.scrollIntoView = () => {};
  vi.stubGlobal("fetch", (url: string) =>
    Promise.resolve({ ok: true, json: async () => (url.includes("bg") ? BG : WORLD) }),
  );
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const Page = Route.options.component!;
const field = (label: string) => screen.getByLabelText(label) as HTMLInputElement;
const type = (label: string, value: string) =>
  fireEvent.change(field(label), { target: { value } });
const submit = () => fireEvent.click(screen.getByRole("button", { name: "Изчисли картата" }));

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

describe("drawing", () => {
  const sofia = { name: "София", region: "", lat: 42.6975, lon: 23.3242, timeZone: "Europe/Sofia" };
  const charts = Array.from({ length: 120 }, (_, i) => {
    const date = new Date(Date.UTC(1950, i * 7, 1 + (i % 27))).toISOString().slice(0, 10);
    const { result } = chartFor(sofia, { date, time: "12:00", houseSystem: "placidus" });
    if (!result.ok) throw new Error(result.error.code);
    return result.chart;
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

  it("puts only signs on the share picture", () => {
    const text = shareShapes(charts[0]!).flatMap((shape) =>
      shape.kind === "text" ? [shape.text] : [],
    );
    expect(text).toEqual([
      "ОРАКУЛ",
      "моето небе при раждането",
      "Слънце",
      expect.any(String),
      "Луна",
      expect.any(String),
      "Асцендент",
      expect.any(String),
      "oracul-taro.lovable.app",
    ]);
    expect(text.join(" ")).not.toMatch(/\d|София/);
  });

  it("has a tarot card for every sign", () => {
    expect(new Set(Array.from({ length: 12 }, (_, i) => cardOfSign(i).slug)).size).toBe(12);
  });
});

describe("/astrologia", () => {
  it("opens with the example, marked as one, and its own texts", () => {
    render(<Page />);
    expect(screen.getByText(/Това е примерна карта/)).toBeInTheDocument();
    expect(screen.getByText(EXAMPLE_PLANETS.Moon)).toBeInTheDocument();
    for (const { title } of EXAMPLE_THEMES) expect(screen.getByText(title)).toBeInTheDocument();
    expect(screen.queryByText(PENDING)).toBeNull();
    expect(screen.getByText(/не буквална смърт/)).toBeInTheDocument();
    expect(screen.getByText(/повод за самонаблюдение, не прогноза/)).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/МОК|Тук идва|етап 5|В истинския сайт/);
  });

  it("never shows the example texts for another chart", async () => {
    render(<Page />);
    type("Дата на раждане", "15.07.1985");
    type("Час", "08:00");
    submit();
    await screen.findByRole("heading", { name: "Слънце в Рак" });
    expect(screen.getAllByText(PENDING)).toHaveLength(2);
    expect(screen.queryByText(/Това е примерна карта/)).toBeNull();
    for (const id of PLANET_IDS)
      expect(document.body.textContent).not.toContain(EXAMPLE_PLANETS[id]);
    for (const { title } of EXAMPLE_THEMES) expect(screen.queryByText(title)).toBeNull();
  });

  it("explains bad dates and hours, and asks which of two repeated hours is meant", async () => {
    render(<Page />);
    type("Дата на раждане", "31.02.2001");
    submit();
    expect(await screen.findByRole("alert")).toHaveTextContent("Такава дата няма");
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

  it("drops the ascendant and houses at once when the hour is unknown", async () => {
    render(<Page />);
    fireEvent.click(screen.getByLabelText("Не знам часа на раждане"));
    expect(await screen.findByText("Асцендент: неизвестен")).toBeInTheDocument();
    expect(screen.queryByRole("columnheader", { name: "Дом" })).toBeNull();
    expect(field("Час").value).toBe("неизвестен");
  });

  it("lets the keyboard pick a city and a planet", async () => {
    render(<Page />);
    const city = field("Град");
    fireEvent.focus(city);
    fireEvent.change(city, { target: { value: "пловд" } });
    const list = await screen.findByRole("listbox");
    await within(list).findAllByRole("option");
    fireEvent.keyDown(city, { key: "Enter" });
    expect(city.value).toBe("Пловдив");
    fireEvent.keyDown(screen.getByRole("button", { name: /^Сатурн в/ }), { key: "Enter" });
    expect(screen.getByRole("heading", { name: "Сатурн в Козирог" })).toBeInTheDocument();
  });

  it("keeps birth data out of anything a plain form submission would send", () => {
    const { container } = render(<Page />);
    expect(container.querySelectorAll("form [name]")).toHaveLength(0);
  });
});
