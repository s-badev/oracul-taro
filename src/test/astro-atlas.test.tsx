import { readFileSync } from "node:fs";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Atlas } from "@/components/astro/Atlas";
import { Elements } from "@/components/astro/Elements";
import { Moon } from "@/components/astro/Moon";
import { Planets } from "@/components/astro/Planets";
import { Sky } from "@/components/astro/Sky";
import { balanceText, domeOf, solarOf } from "@/components/astro/drawings";
import { moonDisc, moonShareShapes } from "@/components/astro/moon-shapes";
import { SIGN_READINGS } from "@/data/astro-readings";
import { balanceOf, moonMonth, type MoonMonth } from "@/lib/astro";
import type { Place } from "@/lib/astro-places";
import { linksOf } from "@/lib/astro-reading";
import { useStars, type StarMap } from "@/lib/astro-stars";
import {
  chartFor,
  daylightText,
  heightText,
  listNames,
  moonText,
  phaseName,
  skyRows,
  type AppliedChart,
} from "@/lib/astro-view";

vi.mock("@tanstack/react-router", async (original) => ({
  ...(await original<typeof import("@tanstack/react-router")>()),
  Link: ({ children }: { children: React.ReactNode }) => <a href="/taro">{children}</a>,
}));
vi.mock("@/components/astro/share-image", () => ({
  renderShareImage: async () => new File([""], "share.png", { type: "image/png" }),
}));

const STARS: StarMap = JSON.parse(readFileSync("public/sky/stars.json", "utf8"));
const SOFIA: Place = {
  name: "София",
  region: "",
  lat: 42.6975,
  lon: 23.3242,
  timeZone: "Europe/Sofia",
};
const SYDNEY: Place = {
  name: "Сидни",
  region: "Австралия",
  lat: -33.87,
  lon: 151.21,
  timeZone: "Australia/Sydney",
};
function applied(date: string, time: string | null, place: Place = SOFIA): AppliedChart {
  const { input, result } = chartFor(place, { date, time, houseSystem: "placidus" });
  if (!result.ok) throw new Error(result.error.code);
  return { input, place, chart: result.chart };
}
const sample = () => applied("1990-03-15", "14:30");

let fetched: string[] = [];
beforeEach(() => {
  fetched = [];
  vi.stubGlobal("fetch", async (url: string) => {
    fetched.push(url);
    return { ok: true, json: async () => STARS };
  });
  // jsdom has no layout; the fit of the pages is checked in a browser.
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      disconnect() {}
    },
  );
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function SkyWithStars({ value }: { value: AppliedChart }) {
  return <Sky applied={value} sky={useStars(value.chart.timeKnown)} />;
}

describe("the sky section", () => {
  it("shows a chart as in the approved mock, and picks from the table", async () => {
    const { container } = render(<SkyWithStars value={sample()} />);
    expect(screen.getByRole("heading", { name: "Небето над София" })).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Меркурий: знак Риби, съзвездие Водолей" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Над хоризонта: 35° високо, на югозапад. Било е ден, затова звездите не са се виждали, но са били там.",
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText("КАСИОПЕЯ")).toBeNull();
    expect(await screen.findByText("КАСИОПЕЯ")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Луна" }));
    expect(
      screen.getByRole("heading", { name: "Луна: знак Скорпион, съзвездие Везни" }),
    ).toBeInTheDocument();
    expect(screen.getByText(/^Под хоризонта по това време\. Било е ден/)).toBeInTheDocument();
    expect(container.querySelectorAll("svg [id]")).toHaveLength(0);
  });

  it("draws no sky without an hour, does not fetch the stars and drops the last column", () => {
    render(<SkyWithStars value={applied("1990-03-17", null)} />);
    expect(screen.getByText("Небето зависи от часа. Без него не се рисува.")).toBeInTheDocument();
    expect(screen.queryByRole("img")).toBeNull();
    expect(screen.queryByRole("columnheader", { name: "Небе" })).toBeNull();
    const moon = screen.getByRole("cell", { name: "Луна" }).closest("tr")!;
    expect(within(moon).getByText("Скорпион или Стрелец")).toBeInTheDocument();
    expect(within(moon).getByText("Везни или Скорпион")).toBeInTheDocument();
    expect(fetched).toEqual([]);
  });

  it("offers another try when the stars do not load", async () => {
    vi.resetModules();
    const fresh = await import("@/lib/astro-stars");
    const Fresh = () => <Sky applied={sample()} sky={fresh.useStars(true)} />;
    vi.stubGlobal("fetch", async () => ({ ok: false, status: 500 }));
    render(<Fresh />);
    expect(await screen.findByRole("alert")).toHaveTextContent("Звездите не се заредиха");
    vi.stubGlobal("fetch", async () => ({ ok: true, json: async () => STARS }));
    fireEvent.click(screen.getByRole("button", { name: "Опитай пак" }));
    await waitFor(() => expect(screen.queryByRole("alert")).toBeNull());
    expect(await screen.findByText("КАСИОПЕЯ")).toBeInTheDocument();
  });

  it("tells day, twilight and night by the height of the Sun", () => {
    expect([0.1, 0, -3, -6, -6.1].map(daylightText)).toEqual([
      "Било е ден, затова звездите не са се виждали, но са били там.",
      "Било е по здрач.",
      "Било е по здрач.",
      "Било е по здрач.",
      "Било е тъмно.",
    ]);
    expect(heightText({ alt: 0.4, az: 359 })).toBe(
      "Над хоризонта: по-малко от 1° високо, на север.",
    );
  });

  it.each([false, true])("keeps symbols apart and everything above the horizon", (small) => {
    const charts = Array.from({ length: 60 }, (_, i) =>
      applied(
        new Date(Date.UTC(1950, i * 14, 1 + (i % 27))).toISOString().slice(0, 10),
        `${String((i * 5) % 24).padStart(2, "0")}:17`,
        i % 2 ? SYDNEY : SOFIA,
      ),
    );
    for (const value of charts) {
      const dome = domeOf(value, skyRows(value), STARS, small);
      for (const a of dome.marks) {
        expect(Math.hypot(a.x, a.y)).toBeLessThanOrEqual(354.1);
        for (const b of dome.marks)
          if (a.id < b.id)
            expect(
              Math.hypot(a.x - b.x, a.y - b.y),
              `${value.chart.utc} ${a.id} ${b.id}`,
            ).toBeGreaterThan(2 * dome.mark - 4);
      }
      for (const shape of dome.under)
        if (shape.kind === "path")
          for (const [, x, y] of shape.d.matchAll(/[ML](-?[\d.]+) (-?[\d.]+)/g))
            expect(Math.hypot(Number(x), Number(y))).toBeLessThanOrEqual(360.02);
      const names = dome.under.flatMap((shape) => (shape.kind === "text" ? [shape.text] : []));
      expect(names.length).toBeGreaterThan(2);
      for (const name of names) expect(name).toMatch(/^[А-Я ]+$/);
    }
  });
});

describe("the Moon section", () => {
  const month = (age: number, phase = (age / 29.5) * 360): MoonMonth => ({
    phase,
    lit: (1 - Math.cos((phase * Math.PI) / 180)) / 2,
    age,
    quarters: [0, 7.4, 14.75, 22.1, 29.5].map((day) => ({ utc: 0, day })),
  });

  it("says before or after the full moon, and one day in the singular", () => {
    expect(moonText(month(5))).toBe(
      "Осветена на 26%. 5 дни след новолуние и 10 дни преди пълнолуние.",
    );
    expect(moonText(month(13.7))).toContain("14 дни след новолуние и 1 ден преди пълнолуние");
    expect(moonText(month(15.9))).toContain("16 дни след новолуние и 1 ден след пълнолуние");
    expect(moonText(month(14.8))).toContain("и по-малко от ден след пълнолуние");
    expect(moonText(month(1))).toContain("1 ден след новолуние");
    expect(moonText(month(0.2))).toContain("По-малко от ден след новолуние");
    expect(moonText(month(29.2))).toContain("По-малко от ден преди новолуние");
  });

  it("names the phases", () => {
    expect(
      [0, 45, 90, 135, 180, 225, 270, 315, 359].map((phase) => phaseName(month(0, phase))),
    ).toEqual([
      "Новолуние",
      "Растящ сърп",
      "Първа четвърт",
      "Растяща изпъкнала луна",
      "Пълнолуние",
      "Намаляваща изпъкнала луна",
      "Последна четвърт",
      "Намаляващ сърп",
      "Новолуние",
    ]);
  });

  it("calls a disc that reads 0% a new moon, in the page, the picture and the text", () => {
    const value = applied("1987-08-23", "23:30");
    const eve = moonMonth(Date.parse(value.chart.utc));
    expect(eve.phase).toBeLessThan(354);
    expect(phaseName(eve)).toBe("Новолуние");
    expect(moonText(eve)).toMatch(/^Осветена на 0%\. .+ преди новолуние/);
    const words = moonShareShapes(eve).flatMap((shape) =>
      shape.kind === "text" ? [shape.text] : [],
    );
    expect(words).toContain("Новолуние");
    render(<Moon applied={value} />);
    expect(screen.getByRole("heading", { name: "Новолуние" })).toBeInTheDocument();
    cleanup();
    render(<Atlas applied={value} sky={{ stars: STARS, failed: false, retry() {} }} />);
    expect(document.querySelector(".astro-print")!.textContent).toContain("Новолуние");
    expect(document.querySelector(".astro-print")!.textContent).not.toContain("Намаляващ сърп");
    // From 0.5% on the crescent has its own name again, on both sides.
    expect([8, 9, 351, 352].map((phase) => phaseName(month(0, phase)))).toEqual([
      "Новолуние",
      "Растящ сърп",
      "Намаляващ сърп",
      "Новолуние",
    ]);
  });

  it("hatches the dark side only: left while waxing, right while waning", () => {
    const area = (phase: number) => {
      const path = moonDisc(0, 0, 100, phase).find(
        (shape) => shape.kind === "path" && shape.tone === "hatch",
      );
      const d = path?.kind === "path" ? path.d : "";
      const lines = [...d.matchAll(/M(-?[\d.]+) (-?[\d.]+)L(-?[\d.]+) (-?[\d.]+)/g)].map((m) =>
        m.slice(1).map(Number),
      ) as [number, number, number, number][];
      for (const [x1, y1, x2, y2] of lines) {
        expect(Math.hypot(x1, y1)).toBeLessThan(100.1);
        expect(Math.hypot(x2, y2)).toBeLessThan(100.1);
      }
      const length = (side: number) =>
        lines
          .filter(([x1, , x2]) => Math.sign(x1 + x2) === side)
          .reduce((sum, [x1, y1, x2, y2]) => sum + Math.hypot(x2 - x1, y2 - y1), 0);
      // The lines are 4 / √2 apart, so their length gives the hatched share of the disc.
      const share = (value: number) => (value * 4) / Math.SQRT2 / (Math.PI * 100 * 100);
      return { left: share(length(-1)), right: share(length(1)) };
    };
    for (const phase of [0, 30, 90, 140, 180, 225, 270, 330, 360]) {
      const { left, right } = area(phase);
      const dark = (1 + Math.cos((phase * Math.PI) / 180)) / 2;
      expect(left + right, String(phase)).toBeCloseTo(dark, 1);
    }
    expect(area(45).left).toBeGreaterThan(area(45).right);
    expect(area(315).right).toBeGreaterThan(area(315).left);
    expect(area(90).right).toBeCloseTo(0, 2);
    expect(area(270).left).toBeCloseTo(0, 2);
  });

  it("puts the phase on the share picture without a date, an hour or a city", () => {
    const texts = moonShareShapes(month(0, 225)).flatMap((shape) =>
      shape.kind === "text" ? [shape.text] : [],
    );
    expect(texts).toEqual([
      "ОРАКУЛ",
      "луната в моя ден",
      "Намаляваща изпъкнала луна",
      "oracul-taro.lovable.app",
    ]);
  });

  it("counts from noon without an hour, and says so", () => {
    const { rerender } = render(<Moon applied={sample()} />);
    expect(
      screen.getByText("Осветена на 85%. 18 дни след новолуние и 4 дни след пълнолуние."),
    ).toBeInTheDocument();
    for (const date of ["25.02", "04.03", "11.03", "19.03", "26.03", "15.03"])
      expect(screen.getByText(date)).toBeInTheDocument();
    rerender(<Moon applied={applied("1990-03-15", null)} />);
    expect(screen.getByText(/Часът е неизвестен, затова е смятано за 12:00\./)).toBeInTheDocument();
    expect(screen.getByText("Луна в Скорпион")).toBeInTheDocument();
  });
});

describe("the planets section", () => {
  it("switches between the inner and the outer planets", () => {
    render(<Planets applied={sample()} />);
    expect(screen.getByRole("heading", { name: "Меркурий в Риби" })).toBeInTheDocument();
    expect(
      screen.getByText(
        "Линията от Земята през Меркурий сочи към Риби. Затова в картата планетата стои в този знак.",
      ),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Външни" }));
    expect(screen.getByRole("heading", { name: "Юпитер в Рак" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Плутон" }));
    expect(
      screen.getByText(/Отбелязан е с R: гледан от Земята, тогава се е движел назад\./),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Вътрешни" }));
    expect(screen.getByRole("heading", { name: "Меркурий в Риби" })).toBeInTheDocument();
  });

  it("leads the line of sight from the Earth through the planet", () => {
    for (const [view, id] of [
      ["inner", "Mercury"],
      ["inner", "Venus"],
      ["inner", "Mars"],
      ["outer", "Jupiter"],
      ["outer", "Pluto"],
    ] as const) {
      const { base, marks } = solarOf(sample(), view, id);
      const sight = base.find(
        (shape) => shape.kind === "line" && shape.tone === "azure" && !shape.dash,
      );
      if (sight?.kind !== "line") throw new Error("No line of sight");
      const { x, y } = marks.find((mark) => mark.id === id)!;
      const [dx, dy] = [sight.x2 - sight.x1, sight.y2 - sight.y1];
      const off = Math.abs(dx * (y - sight.y1) - dy * (x - sight.x1)) / Math.hypot(dx, dy);
      expect(off, id).toBeLessThan(0.3);
      expect(Math.hypot(sight.x2, sight.y2)).toBeCloseTo(260, 0);
    }
  });
});

describe("the elements section", () => {
  it("sums a chart up as in the approved mock", () => {
    render(<Elements chart={sample().chart} />);
    expect(
      screen.getByText("Най-много: вода (5 от 10). Без нито една планета: огън."),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("img")).toHaveLength(10);
    expect(screen.queryByText(/Не се бро/)).toBeNull();
  });

  it("names the bodies left out without an hour", () => {
    const { rerender } = render(<Elements chart={applied("1990-03-17", null).chart} />);
    expect(screen.getByText("Най-много: вода (4 от 9).")).toBeInTheDocument();
    expect(
      screen.getByText("Не се брои, защото сменя знака си през деня: Луна (Скорпион → Стрелец)."),
    ).toBeInTheDocument();
    rerender(<Elements chart={applied("1970-05-21", null).chart} />);
    expect(screen.getByText(/^Не се броят, защото сменят знака си/)).toHaveTextContent(
      "Слънце (Телец → Близнаци), Луна (Скорпион → Стрелец).",
    );
  });

  it("shares the first place when elements are equal", () => {
    const balance = balanceOf(sample().chart);
    expect(balanceText({ ...balance, elements: [4, 4, 1, 1], empty: [] })).toBe(
      "Най-много: огън и земя (по 4 от 10).",
    );
    expect(listNames(["а", "б", "в"], "или")).toBe("а, б или в");
  });
});

describe("the whole chart as A4 pages", () => {
  const ready = { stars: STARS, failed: false, retry: () => {} };
  const show = (value: AppliedChart, sky: ReturnType<typeof useStars> = ready) =>
    render(<Atlas applied={value} sky={sky} />);
  const button = () => screen.getByRole("button", { name: "Изтегли целия хороскоп (PDF)" });
  const pictures = () => [...document.querySelectorAll<HTMLImageElement>(".astro-print img")];
  // jsdom loads no pictures.
  const loadPictures = () => pictures().forEach((picture) => fireEvent.load(picture));
  const printed = () => [...document.querySelectorAll<HTMLElement>("body > .astro-print > div")];
  const feet = () =>
    printed().map((page) =>
      [...page.querySelector(".astro-sheet-foot")!.children].map((part) => part.textContent),
    );

  it("prints six light pages outside the page and previews the same ones", () => {
    const print = vi.fn();
    vi.stubGlobal("print", print);
    show(sample());
    expect(screen.getByText("PDF · A4 · 6 страници")).toBeInTheDocument();
    expect(feet()).toEqual(
      [1, 2, 3, 4, 5, 6].map((page) => ["ОРАКУЛ · 15.03.1990, 14:30, СОФИЯ", `${page} / 6`]),
    );
    const previews = screen.getAllByRole("img", { name: /^Страница \d: / });
    expect(previews.map((page) => page.getAttribute("aria-label"))).toEqual([
      "Страница 1: Корица",
      "Страница 2: Теми и аркани",
      "Страница 3: Позиция по позиция",
      "Страница 4: Небето",
      "Страница 5: Луната и планетите",
      "Страница 6: Стихии и таблици",
    ]);
    previews.forEach((page, i) => {
      expect(page.textContent).toBe(printed()[i]!.textContent);
      expect(page).toHaveClass("astro-light");
    });
    expect(document.querySelector(".astro-print")).toHaveClass("astro-light");
    // Two copies of every drawing must not share an id.
    const ids = [...document.querySelectorAll("[id]")].map(({ id }) => id);
    expect(new Set(ids).size).toBe(ids.length);
    loadPictures();
    fireEvent.click(button());
    expect(print).toHaveBeenCalledOnce();
    expect(fetched).toEqual([]);
  });

  it("names the chosen village on the cover, over the sky and at the foot", () => {
    const place: Place = {
      name: "Жеравна",
      region: "обл. Сливен",
      lat: 42.8333,
      lon: 26.4667,
      timeZone: "Europe/Sofia",
    };
    show(applied("1985-07-15", "08:00", place));
    const pages = printed().map((page) => page.textContent!);
    expect(pages[0]).toContain("15 ЮЛИ 1985 · 08:00 · ЖЕРАВНА");
    expect(pages[3]).toContain("Небето над Жеравна");
    expect(feet()[0]![0]).toBe("ОРАКУЛ · 15.07.1985, 08:00, ЖЕРАВНА");
    cleanup();
    render(<Sky applied={applied("1985-07-15", "08:00", place)} sky={ready} />);
    expect(screen.getByRole("heading", { name: "Небето над Жеравна" })).toBeInTheDocument();
  });

  it("waits until every picture has loaded or failed, but no longer than five seconds", () => {
    const { rerender } = show(sample());
    expect(pictures()).toHaveLength(3);
    expect(pictures().map((picture) => picture.getAttribute("loading"))).toEqual(
      Array(3).fill("eager"),
    );
    const [first, second, third] = pictures() as [
      HTMLImageElement,
      HTMLImageElement,
      HTMLImageElement,
    ];
    fireEvent.load(first);
    fireEvent.error(second);
    expect(button()).toBeDisabled();
    fireEvent.load(third);
    expect(button()).toBeEnabled();
    // The failed one leaves the framed name of the card.
    expect(pictures()).toHaveLength(2);

    vi.useFakeTimers();
    try {
      rerender(<Atlas applied={applied("1985-07-15", "08:00")} sky={ready} />);
      expect(button()).toBeDisabled();
      act(() => void vi.advanceTimersByTime(4900));
      expect(button()).toBeDisabled();
      act(() => void vi.advanceTimersByTime(200));
      expect(button()).toBeEnabled();
    } finally {
      vi.useRealTimers();
    }
  });

  it("puts the cards on top of page two, then the links", () => {
    show(sample());
    const page = printed()[1]!;
    expect([...page.querySelectorAll("h2")].map((title) => title.textContent)).toEqual([
      "Трите аркана",
      "Връзки в картата",
      ...(linksOf(sample().chart).length < 3 ? ["Аспектите в картата"] : []),
    ]);
    const cards = [...page.querySelectorAll(".astro-sheet-arcana > div")].map((card) => [
      card.querySelector("h3")!.textContent,
      ...[...card.querySelectorAll(".astro-u")].map((point) => point.textContent),
    ]);
    expect(cards).toEqual([
      ["XVIII · Луната", "СЛЪНЦЕ В РИБИ"],
      ["XIII · Смъртта", "ЛУНА В СКОРПИОН"],
      ["VIII · Силата", "АСЦЕНДЕНТ В ЛЪВ"],
    ]);
    expect(page.textContent).toContain("не буквална смърт");
    for (const { title, text } of linksOf(sample().chart))
      for (const part of [title, text]) expect(page.textContent).toContain(part);
  });

  it.each([
    ["1982-07-16", "10:20", 0, 13, 36],
    ["1970-01-15", "10:20", 1, 13, 26],
    ["1970-03-15", "10:20", 2, 13, 20],
    ["1982-07-16", null, 0, 11, 36],
  ])("draws every aspect of %s %s in the grid", (date, time, texts, points, cell) => {
    const value = applied(date, time);
    expect(linksOf(value.chart)).toHaveLength(texts);
    show(value);
    const grid = printed()[1]!.querySelector(".astro-aspects")!;
    expect(grid.firstElementChild).toHaveAttribute(
      "viewBox",
      `0 0 ${points * cell} ${points * cell}`,
    );
    const pairs = [...grid.querySelectorAll("[data-pair]")];
    expect(pairs).toHaveLength((points * (points - 1)) / 2);
    const marked = pairs.filter((pair) => pair.querySelector("path"));
    expect(marked.map((pair) => pair.getAttribute("data-pair")!.split(" ").sort())).toEqual(
      expect.arrayContaining(value.chart.aspects.map(({ a, b }) => [a, b].sort())),
    );
    expect(marked).toHaveLength(value.chart.aspects.length);
    expect(grid.querySelectorAll("text")).toHaveLength(time ? 2 : 0);
    expect(grid.querySelector(".astro-aspects-legend")!.textContent).toBe(
      "съвпадсекстилтригонквадратураопозиция",
    );
  });

  it("leaves the grid out when three texts fill the page", () => {
    const value = applied("1971-10-15", "10:20");
    expect(linksOf(value.chart)).toHaveLength(3);
    show(value);
    expect(printed()[1]!.querySelector(".astro-aspects")).toBeNull();
    expect(printed()[1]!.textContent).not.toContain("Аспектите в картата");
  });

  it("lists the slow points under the read ones, with the house only when the hour is known", () => {
    const slow = () => [
      ...[...printed()[2]!.querySelectorAll(".astro-slow > div")].map((point) => [
        point.querySelector("h3")!.textContent,
        point.querySelector(".astro-u")!.textContent,
        point.querySelectorAll("svg").length,
      ]),
    ];
    show(applied("1982-07-16", "10:20"));
    const points = slow();
    expect(points.map(([name]) => name!.toString().split(" ")[0])).toEqual([
      "Юпитер",
      "Сатурн",
      "Уран",
      "Нептун",
      "Плутон",
      "Северен",
    ]);
    expect(points[0]![0]).toBe("Юпитер в Скорпион");
    for (const [, place] of points) expect(place).toMatch(/^\d+°\d\d′ · [IVX]+ дом( · R)?$/);
    expect(points.find(([name]) => name === "Уран в Стрелец")![1]).toMatch(/ · R$/);
    expect(points[5]![1]).not.toContain("R");
    expect(printed()[2]!.textContent).not.toMatch(/ в [ВФ]/);
    cleanup();
    show(applied("1982-07-16", null));
    for (const [, place] of slow()) expect(place).not.toContain("дом");
  });

  it("prints the shared texts", () => {
    show(sample());
    const points = printed()[2]!.textContent!;
    for (const [id, sign] of [
      ["Sun", 11],
      ["Moon", 7],
      ["ASC", 4],
    ] as const)
      expect(points).toContain(SIGN_READINGS[id][sign]!);
    expect(points).toContain("24°39′ · IX дом");
    expect(document.body.textContent).not.toMatch(/пример/i);
  });

  it("prints only the points that have a text, and links only when there are any", () => {
    show(applied("1985-07-15", "08:00", SYDNEY));
    const titles = [...printed()[2]!.querySelectorAll(".astro-sheet-points h3")].map(
      (title) => title.textContent!,
    );
    expect(titles.map((title) => title.split(" ")[0])).toEqual([
      "Слънце",
      "Луна",
      "Асцендент",
      "Меркурий",
      "Венера",
      "Марс",
    ]);
    expect(document.body.textContent).not.toContain("още се пише");
    cleanup();
    show(applied("1970-05-21", null));
    expect(document.body.textContent).not.toContain("Връзки в картата");
    expect(screen.getByRole("img", { name: "Страница 2: Аркани" })).toBeInTheDocument();
    expect(printed()[1]!.textContent).toContain("Четирите аркана");
  });

  it("leaves the sky out without an hour and numbers what is left", () => {
    show(applied("1990-03-17", null), { ...ready, stars: null });
    expect(screen.getByText("PDF · A4 · 5 страници")).toBeInTheDocument();
    expect(feet()).toEqual(
      [1, 2, 3, 4, 5].map((page) => ["ОРАКУЛ · 17.03.1990, БЕЗ ЧАС, СОФИЯ", `${page} / 5`]),
    );
    const [cover, , points] = printed().map((page) => page.textContent!);
    expect(cover).toContain("17 МАРТ 1990 · БЕЗ ЧАС · СОФИЯ");
    expect(cover).toContain("Скорпион или Стрелец");
    expect(cover).toContain("2°30′ Стрелец по обяд");
    expect(cover).not.toContain("АСЦЕНДЕНТ");
    // The Moon changes sign that day, so neither text is hers.
    expect(points).not.toContain("Луна");
    expect(document.body.textContent).not.toContain("Небето над");
    loadPictures();
    expect(button()).toBeEnabled();
  });

  it("waits for the stars, and offers another try when they fail", () => {
    const retry = vi.fn();
    show(sample(), { stars: null, failed: true, retry });
    loadPictures();
    expect(button()).toBeDisabled();
    fireEvent.click(within(screen.getByRole("alert")).getByRole("button", { name: "Опитай пак" }));
    expect(retry).toHaveBeenCalledOnce();
  });
});
