import { act, cleanup, fireEvent, render, renderHook, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { HeroDeck } from "@/components/HeroDeck";
import { dailyPicks, dateKey, useToday } from "@/lib/daily";

afterEach(() => { cleanup(); vi.useRealTimers(); });

describe("daily hero rules", () => {
  it("repeated flips change faces without selecting another daily card", () => {
    const card = dailyPicks(new Date(2026, 11, 4, 12)).card;
    function Deck() {
      const [open, setOpen] = useState(false);
      return <HeroDeck card={card} open={open} onToggle={() => setOpen(value => !value)} />;
    }
    render(<Deck />);
    const button = screen.getByRole("button");
    for (let i = 0; i < 10; i++) {
      fireEvent.click(button);
      expect(button.getAttribute("aria-pressed")).toBe(String(i % 2 === 0));
      expect(screen.getByAltText(`${card.name} — Райдър–Уейт–Смит`).getAttribute("src")).toContain(card.file);
    }
  });
  it("refreshes and repeat visits on the same local date preserve the card", () => {
    const dates = [new Date(2026, 11, 4, 0, 0), new Date(2026, 11, 4, 12), new Date(2026, 11, 4, 23, 59, 59)];
    const first = dailyPicks(dates[0] ?? new Date(2026, 11, 4)).card;
    for (const date of dates) expect(dailyPicks(new Date(date)).card).toEqual(first);
  });
  it("updates picks at the existing local-midnight polling boundary", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 4, 23, 59, 50));
    const { result } = renderHook(useToday);
    expect(result.current && dateKey(result.current)).toBe("2026-12-04");
    act(() => vi.advanceTimersByTime(30_000));
    expect(result.current && dateKey(result.current)).toBe("2026-12-05");
    expect(result.current && dailyPicks(result.current).card).toEqual(dailyPicks(new Date(2026, 11, 5)).card);
  });
});