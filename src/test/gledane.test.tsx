import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Route } from "@/routes/gledane";
import { TAROT } from "@/data/tarot";

vi.mock("@tanstack/react-router", async (original) => ({
  ...(await original<typeof import("@tanstack/react-router")>()),
  Link: ({
    children,
    to,
    params,
    className,
  }: {
    children: React.ReactNode;
    to: string;
    params?: { slug: string };
    className?: string;
  }) => (
    <a href={params ? to.replace("$slug", params.slug) : to} className={className}>
      {children}
    </a>
  ),
}));

vi.mock("@/lib/tarot-draw", () => ({
  draw: (n: number) =>
    [
      { slug: "glupakat", reversed: false },
      { slug: "zhrichkata", reversed: true },
      { slug: "svetat", reversed: false },
      { slug: "imperatorat", reversed: false },
      { slug: "silata", reversed: true },
      { slug: "lunata", reversed: false },
      { slug: "kulata", reversed: true },
    ].slice(0, n),
}));

const Page = Route.options.component!;
const MEANING = "Значението на гледането";
const journal = () =>
  JSON.parse(localStorage.getItem("oracle-journal-v1") ?? "{}") as {
    entries?: { spread: string; question?: string; cards: unknown[] }[];
  };
const backs = () => document.querySelectorAll(".card-back").length;
const positions = () =>
  [...document.querySelectorAll(".reading-position")].map((e) => e.textContent);
const STEPS = "Как протича";
const sizeButton = (n: 3 | 6 | 7) => screen.getByRole("button", { name: `${n} карти` });

afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe("/gledane", () => {
  it("shows no meaning before drawing", () => {
    render(<Page />);
    expect(screen.getByRole("heading", { name: "Гледай ми на Таро" })).toBeInTheDocument();
    expect(screen.getByText("Картите са повод за размисъл, не прогноза.")).toBeInTheDocument();
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(screen.queryByText(/Твоят въпрос/)).toBeNull();
    expect(screen.queryByText(MEANING)).toBeNull();
    expect(screen.getByText("Таро е повод за размисъл, а не прогноза.")).toBeInTheDocument();
  });

  it("flips one card at a time and only shows the meaning after the third", () => {
    render(<Page />);
    fireEvent.click(screen.getByRole("button", { name: /Разбъркай и изтегли/ }));
    expect(screen.getByRole("status")).toHaveTextContent("Обърнати 0 от 3");
    // Only the next card can be flipped.
    expect(screen.getByRole("button", { name: "Обърни карта 2. Сега" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Обърни карта 1. Минало" }));
    fireEvent.click(screen.getByRole("button", { name: "Обърни следващата" }));
    expect(screen.getByRole("status")).toHaveTextContent("Обърнати 2 от 3");
    expect(screen.getByText("обърната")).toBeInTheDocument();
    expect(screen.queryByText(MEANING)).toBeNull();
    expect(localStorage.getItem("oracle-journal-v1")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Обърни карта 3. Посока" }));
    expect(screen.getByRole("heading", { name: MEANING })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: MEANING })).toHaveFocus();
    expect(screen.getByText("Вода · Въздух · Земя")).toBeInTheDocument();
    expect(
      screen.getByText("Обърната е картата „Сега“. Там е мястото, което иска най-много внимание."),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Малахит" })).toHaveAttribute(
      "href",
      "/kristali/malahit",
    );
    expect(screen.getByText("Глупакът", { selector: "b" })).toBeInTheDocument();
    const paragraph = screen.getByText("Глупакът", { selector: "b" }).closest("p")!;
    expect(paragraph).toHaveTextContent(
      `В миналото стои Глупакът: начало и доверие. Сега Жрицата е обърната карта. ${TAROT.find((c) => c.slug === "zhrichkata")!.reversed} Посоката е Светът: цялост и завършек.`,
    );
    expect(paragraph.textContent).not.toContain("обърнатата");
  });

  it("saves the reading to the almanac and offers to open it", () => {
    render(<Page />);
    fireEvent.click(screen.getByRole("button", { name: /Разбъркай и изтегли/ }));
    fireEvent.click(screen.getByRole("button", { name: "Обърни всички" }));
    const entries = journal().entries ?? [];
    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({
      type: "reading",
      spread: "Гледане · три карти",
      cards: [
        { slug: "glupakat", reversed: false, position: "Минало" },
        { slug: "zhrichkata", reversed: true, position: "Сега" },
        { slug: "svetat", reversed: false, position: "Посока" },
      ],
    });
    expect(screen.getByRole("link", { name: /Отвори моя алманах/ })).toHaveAttribute(
      "href",
      "/dnevnik",
    );
    expect(screen.queryByRole("button", { name: /Запази в алманаха/ })).toBeNull();
    expect(entries[0]).not.toHaveProperty("question");
  });

  it("hides the meaning after „Ново гледане“", () => {
    render(<Page />);
    fireEvent.click(screen.getByRole("button", { name: /Разбъркай и изтегли/ }));
    fireEvent.click(screen.getByRole("button", { name: "Обърни всички" }));
    fireEvent.click(screen.getByRole("button", { name: /Ново гледане/ }));
    expect(screen.queryByText(MEANING)).toBeNull();
    expect(screen.queryByRole("status")).toBeNull();
    expect(screen.getByRole("button", { name: /Разбъркай и изтегли/ })).toHaveFocus();
  });

  it("still flips and reads when the card images fail to load", () => {
    render(<Page />);
    fireEvent.click(screen.getByRole("button", { name: /Разбъркай и изтегли/ }));
    for (const img of screen.getAllByAltText(/Райдър–Уейт–Смит/)) fireEvent.error(img);
    fireEvent.click(screen.getByRole("button", { name: "Обърни всички" }));
    expect(screen.queryAllByAltText(/Райдър–Уейт–Смит/)).toHaveLength(0);
    expect(screen.getByRole("heading", { name: MEANING })).toBeInTheDocument();
  });

  it("switches between three and six card places before drawing", () => {
    render(<Page />);
    expect(screen.getByRole("group", { name: "Брой карти" })).toBeInTheDocument();
    expect(sizeButton(3)).toHaveAttribute("aria-pressed", "true");
    expect(backs()).toBe(3);
    expect(positions()).toEqual(["1. Минало", "2. Сега", "3. Посока"]);
    expect(screen.getByText("Откъде идваш")).toBeInTheDocument();
    expect(screen.queryByText("Отвън: какво се вижда")).toBeNull();

    fireEvent.click(sizeButton(6));
    expect(sizeButton(6)).toHaveAttribute("aria-pressed", "true");
    expect(sizeButton(3)).toHaveAttribute("aria-pressed", "false");
    expect(backs()).toBe(6);
    expect(positions()).toEqual([
      "1. Минало",
      "2. Сега",
      "3. Посока",
      "4. Корен",
      "5. Скрито",
      "6. Нужда",
    ]);
    expect(screen.getByText("Отвън: какво се вижда")).toBeInTheDocument();
    expect(screen.getByText("Отвътре: какво е скрито")).toBeInTheDocument();
    expect(screen.getByText("От какво имаш нужда")).toBeInTheDocument();

    fireEvent.click(sizeButton(3));
    expect(backs()).toBe(3);
    expect(screen.queryByText("Отвътре: какво е скрито")).toBeNull();
  });

  it("shows „Как протича“ and the size choice only before drawing", () => {
    render(<Page />);
    expect(screen.getByRole("heading", { name: STEPS })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Прочети значението" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Разбъркай и изтегли/ }));
    expect(screen.queryByRole("heading", { name: STEPS })).toBeNull();
    expect(screen.queryByRole("group", { name: "Брой карти" })).toBeNull();
  });

  it("reads six cards in two labelled paragraphs, saves them and keeps the choice after „Ново гледане“", () => {
    render(<Page />);
    fireEvent.click(sizeButton(6));
    fireEvent.click(screen.getByRole("button", { name: /Разбъркай и изтегли/ }));
    expect(screen.getByRole("status")).toHaveTextContent("Обърнати 0 от 6");
    fireEvent.click(screen.getByRole("button", { name: "Обърни следващата" }));
    expect(screen.queryByText(MEANING)).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Обърни всички" }));
    expect(screen.getByRole("heading", { name: MEANING })).toHaveFocus();
    expect(screen.getByText("Отвън.")).toBeInTheDocument();
    const inner = screen.getByText("Отвътре.").closest("p")!;
    expect(inner).toHaveTextContent(
      `Отвътре. Коренът е Императорът: структура и опора. Скритото е Силата като обърната карта. ${TAROT.find((c) => c.slug === "silata")!.reversed} Нуждата е Луната: сънища и несигурност.`,
    );
    expect(screen.getByText("Отвън и отвътре")).toBeInTheDocument();
    expect(screen.getByText("2 от 6")).toBeInTheDocument();
    expect(journal().entries?.[0]).toMatchObject({
      spread: "Гледане · шест карти",
      cards: [
        { slug: "glupakat", position: "Минало" },
        { slug: "zhrichkata", position: "Сега" },
        { slug: "svetat", position: "Посока" },
        { slug: "imperatorat", position: "Корен" },
        { slug: "silata", reversed: true, position: "Скрито" },
        { slug: "lunata", position: "Нужда" },
      ],
    });

    fireEvent.click(screen.getByRole("button", { name: /Ново гледане/ }));
    expect(screen.queryByText(MEANING)).toBeNull();
    expect(sizeButton(6)).toHaveAttribute("aria-pressed", "true");
    expect(backs()).toBe(6);
    expect(screen.getByRole("heading", { name: STEPS })).toBeInTheDocument();
  });

  it("shows seven backs on the horseshoe with their positions and hints", () => {
    render(<Page />);
    expect(sizeButton(7)).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(sizeButton(7));
    expect(sizeButton(7)).toHaveAttribute("aria-pressed", "true");
    expect(backs()).toBe(7);
    const labels = [...document.querySelectorAll(".horseshoe-position")].map((e) => e.textContent);
    expect(labels).toEqual([
      "1. Минало",
      "2. Сега",
      "3. Скрито влияние",
      "4. Ти",
      "5. Околните",
      "6. Съвет",
      "7. Резултат",
    ]);
    expect(screen.getByText("Какво действа, без да се вижда")).toBeInTheDocument();
    expect(screen.getByText("Накъде води, ако нищо не се промени")).toBeInTheDocument();
    expect(screen.queryByText("Отвън: какво се вижда")).toBeNull();
    expect(screen.getByText(/се теглят три, шест или седем карти/)).toBeInTheDocument();
  });

  it("lists the card texts for seven cards only, then reads the meaning and keeps the choice", () => {
    render(<Page />);
    fireEvent.click(sizeButton(7));
    fireEvent.click(screen.getByRole("button", { name: /Разбъркай и изтегли/ }));
    expect(screen.getByRole("status")).toHaveTextContent("Обърнати 0 от 7");
    expect(document.querySelector(".horseshoe-texts")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Обърни карта 1. Минало" }));
    const list = () => [...document.querySelectorAll(".horseshoe-texts > li")];
    expect(list()).toHaveLength(1);
    expect(list()[0]).toHaveTextContent("1. Минало — Глупакът");
    expect(screen.queryByText(MEANING)).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Обърни всички" }));
    expect(list()).toHaveLength(7);
    expect(list()[6]).toHaveTextContent(
      `7. Резултат — Кулатаобърната${TAROT.find((c) => c.slug === "kulata")!.reversed}`,
    );
    expect(screen.getByRole("heading", { name: MEANING })).toHaveFocus();
    expect(screen.getByText("Съвет и резултат")).toBeInTheDocument();
    expect(screen.getByText("Резултатът е несигурен")).toBeInTheDocument();
    expect(screen.getByText("3 от 7")).toBeInTheDocument();
    expect(journal().entries?.[0]).toMatchObject({
      spread: "Гледане · седем карти",
      cards: [
        { slug: "glupakat", position: "Минало" },
        { slug: "zhrichkata", position: "Сега" },
        { slug: "svetat", position: "Скрито влияние" },
        { slug: "imperatorat", position: "Ти" },
        { slug: "silata", position: "Околните" },
        { slug: "lunata", position: "Съвет" },
        { slug: "kulata", reversed: true, position: "Резултат" },
      ],
    });

    fireEvent.click(screen.getByRole("button", { name: /Ново гледане/ }));
    expect(screen.queryByText(MEANING)).toBeNull();
    expect(document.querySelector(".horseshoe-texts")).toBeNull();
    expect(sizeButton(7)).toHaveAttribute("aria-pressed", "true");
    expect(backs()).toBe(7);
  });

  it("has no card-text list for three or six cards", () => {
    render(<Page />);
    for (const n of [3, 6] as const) {
      fireEvent.click(sizeButton(n));
      fireEvent.click(screen.getByRole("button", { name: /Разбъркай и изтегли/ }));
      fireEvent.click(screen.getByRole("button", { name: "Обърни всички" }));
      expect(screen.getByRole("heading", { name: MEANING })).toBeInTheDocument();
      expect(document.querySelector(".horseshoe-texts")).toBeNull();
      expect(document.querySelector(".horseshoe")).toBeNull();
      fireEvent.click(screen.getByRole("button", { name: /Ново гледане/ }));
    }
  });
});
