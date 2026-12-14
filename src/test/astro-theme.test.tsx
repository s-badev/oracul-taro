import { readFileSync } from "node:fs";
import { QueryClient } from "@tanstack/react-query";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SharePicture } from "@/components/astro/ShareCard";
import { renderShareImage } from "@/components/astro/share-image";
import type { Shape } from "@/components/astro/shapes";
import { Route } from "@/routes/__root";

const at = vi.hoisted(() => ({ routeId: "/astrologia" }));
vi.mock("@tanstack/react-router", async (original) => ({
  ...(await original<typeof import("@tanstack/react-router")>()),
  Link: ({ children }: { children: React.ReactNode }) => <a href="/">{children}</a>,
  Outlet: () => null,
  useRouterState: ({ select }: { select: (state: unknown) => unknown }) =>
    select({ matches: [{ routeId: "__root__" }, { routeId: at.routeId }] }),
}));
vi.mock("@/components/astro/share-image", () => ({ renderShareImage: vi.fn() }));

const html = document.documentElement;
const setInk = (ink: boolean) => act(async () => void html.classList.toggle("dark", ink));

beforeEach(() => {
  localStorage.clear();
  html.classList.add("dark");
  at.routeId = "/astrologia";
});
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  vi.unstubAllGlobals();
});

describe("the theme on /astrologia", () => {
  const show = () => {
    vi.spyOn(Route, "useRouteContext").mockReturnValue({ queryClient: new QueryClient() });
    const Root = Route.options.component!;
    return render(<Root />).container.firstElementChild!;
  };

  it("follows the button and forces no palette of its own", () => {
    const shell = show();
    expect(shell.className).toBe("site-shell site-shell-wide");
    fireEvent.click(screen.getByRole("button", { name: "Смени на Пергамент" }));
    expect(html).not.toHaveClass("dark");
    expect(localStorage.getItem("oracle-theme")).toBe("light");
    expect(shell.className).toBe("site-shell site-shell-wide");
    fireEvent.click(screen.getByRole("button", { name: "Смени на Мастило" }));
    expect(html).toHaveClass("dark");
    expect(localStorage.getItem("oracle-theme")).toBe("dark");
  });

  it("opens in the saved theme", () => {
    localStorage.setItem("oracle-theme", "light");
    show();
    expect(html).not.toHaveClass("dark");
    expect(screen.getByRole("button", { name: "Смени на Мастило" })).toBeInTheDocument();
  });

  it("widens no other page", () => {
    at.routeId = "/taro";
    expect(show().className).toBe("site-shell");
  });

  it("has the colours of the Moon in both themes and no night palette", () => {
    const css = readFileSync("src/styles.css", "utf8");
    const block = (selector: string) =>
      new RegExp(`^${selector.replace(".", "\\.")} \\{\\n([^}]*)\\}`, "m").exec(css)![1]!;
    const moon = (selector: string) =>
      [...block(selector).matchAll(/--astro-(\w+): ([^;]+);/g)].map(([, name, value]) => [
        name,
        value,
      ]);
    expect(moon(":root")).toEqual([
      ["lit", "oklch(0.985 0.018 85)"],
      ["mare", "oklch(0.78 0.05 72)"],
      ["shade", "oklch(0.34 0.03 50)"],
      ["hatch", "oklch(0.56 0.04 60)"],
    ]);
    expect(moon(".dark")).toEqual([
      ["lit", "oklch(0.93 0.027 78)"],
      ["mare", "oklch(0.62 0.045 70)"],
      ["shade", "oklch(0.17 0.008 60)"],
      ["hatch", "oklch(0.38 0.03 65)"],
    ]);
    // The printed atlas stays light in both themes.
    expect(moon(".astro-light").map(([, value]) => value)).toEqual([
      "#ffffff",
      "#8a93a5",
      "#3a4356",
      "#7b8598",
    ]);
    expect(css).not.toContain("astro-night");
  });
});

describe("the share picture", () => {
  const shapes: Shape[] = [];
  const draw = vi.mocked(renderShareImage);
  const picture = (
    <SharePicture shapes={shapes} fileName="moon.png" label="Луна" save="Изтегли">
      Само фазата.
    </SharePicture>
  );
  const save = () => screen.getByRole("button", { name: "Изтегли" });

  /** Every drawing waits to be finished by hand. */
  let finish: ((file: File) => void)[] = [];
  let saved: unknown[] = [];
  beforeEach(() => {
    finish = [];
    saved = [];
    draw.mockImplementation(() => new Promise((resolve) => finish.push(resolve)));
    vi.stubGlobal(
      "URL",
      Object.assign(Object.create(URL), {
        createObjectURL: (file: File) => (saved.push(file), "blob:picture"),
        revokeObjectURL: () => {},
      }),
    );
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
  });

  const inkFile = new File(["ink"], "moon.png");
  const parchmentFile = new File(["parchment"], "moon.png");

  it("is drawn again in the new theme, and only the new one can be saved", async () => {
    render(picture);
    expect(draw).toHaveBeenCalledTimes(1);
    await act(async () => finish[0]!(inkFile));
    fireEvent.click(save());
    expect(saved).toEqual([inkFile]);

    await setInk(false);
    await waitFor(() => expect(draw).toHaveBeenCalledTimes(2));
    expect(save()).toBeDisabled();
    await act(async () => finish[1]!(parchmentFile));
    fireEvent.click(save());
    expect(saved[1]).toBe(parchmentFile);
  });

  it("drops a picture that was still being drawn in the old theme", async () => {
    render(picture);
    await setInk(false);
    await waitFor(() => expect(draw).toHaveBeenCalledTimes(2));
    await act(async () => finish[1]!(parchmentFile));
    await act(async () => finish[0]!(inkFile));
    fireEvent.click(save());
    expect(saved[0]).toBe(parchmentFile);
  });

  it("is not drawn again when the theme stays the same", async () => {
    render(picture);
    await act(async () => void html.classList.add("something-else"));
    html.classList.remove("something-else");
    expect(draw).toHaveBeenCalledTimes(1);
  });
});
