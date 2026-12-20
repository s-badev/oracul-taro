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
  draw: () => [
    { slug: "glupakat", reversed: false },
    { slug: "zhrichkata", reversed: true },
    { slug: "svetat", reversed: false },
  ],
}));

const Page = Route.options.component!;
const MEANING = "Значението на гледането";
const journal = () =>
  JSON.parse(localStorage.getItem("oracle-journal-v1") ?? "{}") as {
    entries?: { spread: string; question?: string; cards: unknown[] }[];
  };

afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe("/gledane", () => {
  it("shows no meaning before drawing", () => {
    render(<Page />);
    expect(screen.getByRole("heading", { name: "Гледай ми на Таро" })).toBeInTheDocument();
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

  it("saves the reading to the almanac with its question and offers to open it", () => {
    render(<Page />);
    fireEvent.change(screen.getByLabelText("Твоят въпрос (по желание)"), {
      target: { value: "Накъде?" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Разбъркай и изтегли/ }));
    fireEvent.click(screen.getByRole("button", { name: "Обърни всички" }));
    const entries = journal().entries ?? [];
    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({
      type: "reading",
      spread: "Гледане · три карти",
      question: "Накъде?",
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
});
