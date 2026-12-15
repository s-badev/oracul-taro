import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Atlas } from "@/components/astro/Atlas";
import { BirthForm } from "@/components/astro/BirthForm";
import { ElementsGrid } from "@/components/astro/Elements";
import { InAppNotice } from "@/components/astro/InApp";
import { ShareCard } from "@/components/astro/ShareCard";
import { balanceOf } from "@/lib/astro";
import { chartFor, readDate, readTime, typedDate, typedTime } from "@/lib/astro-view";
import { isInAppBrowser } from "@/lib/in-app";

vi.mock("@/components/astro/share-image", () => ({
  renderShareImage: async () => new File([""], "share.png", { type: "image/png" }),
}));

const WEBKIT = "AppleWebKit/537.36 (KHTML, like Gecko)";
const ANDROID_INSTAGRAM = `Mozilla/5.0 (Linux; Android 14; SM-S911B; wv) ${WEBKIT} Version/4.0 Chrome/131.0.0.0 Mobile Safari/537.36 Instagram 361.0.0.46.88 Android`;
const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15";
const IPHONE_INSTAGRAM = `${IPHONE} (KHTML, like Gecko) Mobile/22B83 Instagram 361.0.0.35.82`;
const CHROME = `Mozilla/5.0 (Linux; Android 10; K) ${WEBKIT} Chrome/131.0.0.0 Mobile Safari/537.36`;

const browse = (userAgent: string) =>
  vi.spyOn(window.navigator, "userAgent", "get").mockReturnValue(userAgent);
const give = (name: string, value: unknown) =>
  Object.defineProperty(navigator, name, { value, configurable: true });

const place = { name: "София", region: "", lat: 42.6975, lon: 23.3242, timeZone: "Europe/Sofia" };
const { input, result } = chartFor(place, {
  date: "1990-03-15",
  time: "14:30",
  houseSystem: "placidus",
});
if (!result.ok) throw new Error(result.error.code);
const applied = { input, place, chart: result.chart };

beforeEach(() => {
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
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  for (const name of ["clipboard", "share", "canShare"]) Reflect.deleteProperty(navigator, name);
});

describe("typing without separators", () => {
  /** Types the keys one by one; „<“ is backspace. Gives the field after every key. */
  const keys = (put: (previous: string, next: string) => string, text: string) => {
    const seen: string[] = [];
    let value = "";
    for (const key of text) {
      value = put(value, key === "<" ? value.slice(0, -1) : value + key);
      seen.push(value);
    }
    return seen;
  };
  const typed = (put: (previous: string, next: string) => string, text: string) =>
    keys(put, text).at(-1);

  it.each([
    ["1030", "10:30"],
    ["930", "9:30"],
    ["0905", "09:05"],
    ["2359", "23:59"],
    ["10.30", "10:30"],
    ["10:30", "10:30"],
    ["9:30", "9:30"],
    ["9.30", "9:30"],
    ["9,30", "9:30"],
  ])("turns the hour %s into %s", (text, hour) => {
    expect(typed(typedTime, text)).toBe(hour);
    expect(readTime(hour)).not.toBeNull();
  });

  it.each([
    ["16071982", "16.07.1982"],
    ["16.07.1982", "16.07.1982"],
    ["16/07/1982", "16.07.1982"],
    ["16,07,1982", "16.07.1982"],
    ["1.7.1982", "1.7.1982"],
    ["1.12.1982", "1.12.1982"],
  ])("turns the date %s into %s", (text, date) => {
    expect(typed(typedDate, text)).toBe(date);
    expect(readDate(date)).not.toBeNull();
  });

  it("never puts a deleted separator back", () => {
    expect(keys(typedTime, "1030<<<<<")).toEqual([
      ...["1", "10:", "10:3", "10:30"],
      ...["10:3", "10:", "10", "1", ""],
    ]);
    expect(keys(typedDate, "1607<<<<<<")).toEqual([
      ...["1", "16.", "16.0", "16.07."],
      ...["16.07", "16.0", "16.", "16", "1", ""],
    ]);
    // A mistyped hour can be corrected after the colon is gone.
    expect(typed(typedTime, "10<<230")).toBe("12:30");
  });

  it("takes pasted values and leaves the words people add", () => {
    expect(typedTime("", "1030")).toBe("10:30");
    expect(typedDate("", "16071982")).toBe("16.07.1982");
    expect(typedTime("14:30 ч", "14:30 ч.")).toBe("14:30 ч.");
    expect(typedDate("15.03.1990 г", "15.03.1990 г.")).toBe("15.03.1990 г.");
  });

  it("works in the fields of the form", () => {
    render(<BirthForm applied={null} onApply={() => {}} />);
    const type = (label: string, text: string) => {
      const field = screen.getByLabelText(label) as HTMLInputElement;
      for (const key of text) fireEvent.change(field, { target: { value: field.value + key } });
      return field.value;
    };
    expect(type("Дата на раждане", "16071982")).toBe("16.07.1982");
    expect(type("Час", "1030")).toBe("10:30");
  });
});

describe("browsers inside other apps", () => {
  it.each([
    ["Instagram on Android", ANDROID_INSTAGRAM],
    ["Instagram on iPhone", IPHONE_INSTAGRAM],
    ["Facebook", `${IPHONE} Mobile/22B83 [FBAN/FBIOS;FBAV/490.0.0.36.107;FBBV/663210932]`],
    ["Facebook on Android", `${CHROME} [FB_IAB/FB4A;FBAV/490.0.0.63.82;]`],
    ["Messenger", `${IPHONE} Mobile/22B83 [FBAN/MessengerForiOS;FBAV/485.0]`],
    ["Line", `${IPHONE} Mobile/22B83 Safari Line/14.19.0`],
    ["TikTok", `${CHROME} musical_ly_2023700010 BytedanceWebview/d8a21c6`],
    ["any other Android view", `Mozilla/5.0 (Linux; Android 14; Pixel 8; wv) ${WEBKIT}`],
  ])("knows %s", (_, userAgent) => expect(isInAppBrowser(userAgent)).toBe(true));

  it.each([
    ["Chrome on Android", CHROME],
    ["Chrome on a computer", `Mozilla/5.0 (Windows NT 10.0; Win64; x64) ${WEBKIT} Chrome/131.0`],
    ["Chrome on iPhone", `${IPHONE} (KHTML, like Gecko) CriOS/131.0.6778.73 Mobile Safari/604.1`],
    ["Safari on iPhone", `${IPHONE} (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1`],
    ["Firefox", "Mozilla/5.0 (Android 14; Mobile; rv:133.0) Gecko/133.0 Firefox/133.0"],
    ["Samsung Internet", `${CHROME.replace("Chrome", "SamsungBrowser/27.0 Chrome")}`],
  ])("lets %s alone", (_, userAgent) => expect(isInAppBrowser(userAgent)).toBe(false));

  const title = "Отворено вътре в друго приложение";

  it("shows no notice in an ordinary browser, nor in what the server draws", () => {
    browse(CHROME);
    const { container } = render(<InAppNotice />);
    expect(container).toBeEmptyDOMElement();
    browse(ANDROID_INSTAGRAM);
    expect(renderToString(<InAppNotice />)).toBe("");
  });

  it("offers the link and Chrome on Android, without any birth data", async () => {
    browse(ANDROID_INSTAGRAM);
    const writeText = vi.fn(async () => {});
    give("clipboard", { writeText });
    render(<InAppNotice />);
    const notice = screen.getByRole("complementary", { name: title });
    expect(notice).toHaveTextContent(/преди да въведеш данните си: те не се пренасят/);
    expect(within(notice).getByText("https://oracul-taro.lovable.app/astrologia")).toBeVisible();
    expect(within(notice).getByRole("link", { name: "Отвори в Chrome" })).toHaveAttribute(
      "href",
      "intent://oracul-taro.lovable.app/astrologia#Intent;scheme=https;package=com.android.chrome;end",
    );
    fireEvent.click(within(notice).getByRole("button", { name: "Копирай линка" }));
    expect(
      await within(notice).findByRole("button", { name: "Линкът е копиран" }),
    ).toBeInTheDocument();
    expect(writeText).toHaveBeenCalledWith("https://oracul-taro.lovable.app/astrologia");
  });

  it("leaves the address selected when it cannot be copied, and no Chrome on iPhone", async () => {
    browse(IPHONE_INSTAGRAM);
    give("clipboard", { writeText: () => Promise.reject(new Error("denied")) });
    render(<InAppNotice />);
    expect(screen.queryByRole("link")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Копирай линка" }));
    await waitFor(() =>
      expect(String(window.getSelection())).toBe("https://oracul-taro.lovable.app/astrologia"),
    );
    expect(screen.getByRole("button", { name: "Копирай линка" })).toBeInTheDocument();
  });

  const sky = { stars: null, failed: false, retry() {} };
  const NO_DOWNLOAD =
    "Изтеглянето не работи вътре в това приложение. Отвори oracul-taro.lovable.app/astrologia в Chrome или Safari.";

  it("has no button for the PDF there, but still shows the pages", () => {
    browse(ANDROID_INSTAGRAM);
    render(<Atlas applied={applied} sky={sky} />);
    expect(screen.getByText(NO_DOWNLOAD)).toBeInTheDocument();
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByText(/прозорецът за печат/)).toBeNull();
    expect(screen.getAllByRole("img", { name: /^Страница/ })).toHaveLength(6);
    cleanup();
    browse(CHROME);
    render(<Atlas applied={applied} sky={sky} />);
    expect(screen.getByRole("button", { name: /PDF/ })).toBeInTheDocument();
    expect(screen.queryByText(NO_DOWNLOAD)).toBeNull();
  });

  it("keeps „Сподели“ for pictures only where the app can share", async () => {
    browse(ANDROID_INSTAGRAM);
    await act(async () => void render(<ShareCard chart={applied.chart} />));
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.getByText(NO_DOWNLOAD)).toBeInTheDocument();
    cleanup();
    give("share", async () => {});
    give("canShare", () => true);
    await act(async () => void render(<ShareCard chart={applied.chart} />));
    expect(screen.getAllByRole("button").map((button) => button.textContent)).toEqual(["Сподели"]);
    expect(screen.getByText(NO_DOWNLOAD)).toBeInTheDocument();
    cleanup();
    browse(CHROME);
    await act(async () => void render(<ShareCard chart={applied.chart} />));
    expect(screen.getAllByRole("button").map((button) => button.textContent)).toEqual([
      "Сподели",
      "Изтегли картинката",
    ]);
  });
});

it("names the qualities in short as well, for narrow screens", () => {
  render(<ElementsGrid balance={balanceOf(applied.chart)} />);
  for (const [short, name] of [
    ["Кард.", "Кардинални"],
    ["Фикс.", "Фиксирани"],
    ["Мут.", "Мутабилни"],
  ] as const) {
    expect(screen.getByText(short)).toHaveAttribute("title", name);
    expect(screen.getByText(name)).toHaveClass("astro-full");
  }
});
