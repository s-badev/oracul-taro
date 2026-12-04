import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { recordDailyOnce, saveReadingOnce, useJournal, type DailyEntry, type JournalState, type ReadingEntry } from "@/lib/journal";

const daily: DailyEntry = { id: "daily-2026-12-04", type: "daily", date: "2026-12-04T08:00:00.000Z", localDate: "2026-12-04", cardSlug: "otshelnikat", question: "Какво ще открия в тишината?", answer: "", eveningNote: "" };
const reading: ReadingEntry = { id: "stable-reading-id", type: "reading", date: "2026-12-04T18:00:00.000Z", spread: "Три карти", cards: [
  { slug: "silata", position: "Минало", reversed: false },
  { slug: "otshelnikat", position: "Настояще", reversed: true },
  { slug: "zvezdata", position: "Бъдеще", reversed: false },
] };

afterEach(() => localStorage.clear());

describe("personal almanac history", () => {
  it("records one daily card per date without replacing an existing reflection", () => {
    const existing: JournalState = { entries: [{ ...daily, answer: "Запазен размисъл" }], cards: [], stones: [] };
    expect(recordDailyOnce(existing, daily)).toBe(existing);
    const nextDay = recordDailyOnce(existing, { ...daily, id: "daily-2026-12-05", localDate: "2026-12-05", cardSlug: "zvezdata" });
    expect(nextDay.entries.filter(entry => entry.type === "daily")).toHaveLength(2);
    expect(nextDay.entries).toContainEqual({ ...daily, answer: "Запазен размисъл" });
  });

  it("saves a completed spread once under its stable ID and preserves its exact draws", () => {
    const initial: JournalState = { entries: [], cards: [], stones: [] };
    const first = saveReadingOnce(initial, reading);
    const repeated = saveReadingOnce(first, { ...reading, date: "2026-12-05T18:00:00.000Z" });
    expect(repeated.entries).toHaveLength(1);
    expect(repeated.entries[0]).toEqual(reading);
    expect(repeated.entries[0]).toMatchObject({ id: "stable-reading-id" });
  });

  it("keeps legacy notes and bookmarks in the exported state", async () => {
    const legacy: JournalState = { entries: [{ id: "legacy-note", type: "note", date: "2025-01-01T12:00:00.000Z", text: "Стара бележка" }], cards: ["glupakat"], stones: ["ametist"] };
    localStorage.setItem("oracle-journal-v1", JSON.stringify(legacy));
    const { result } = renderHook(useJournal);
    await waitFor(() => expect(result.current.state).toEqual(legacy));
    act(() => result.current.saveReading(reading));
    const exported = JSON.stringify(result.current.state);
    expect(exported).toContain("Стара бележка");
    expect(result.current.state.cards).toEqual(["glupakat"]);
    expect(result.current.state.stones).toEqual(["ametist"]);
  });

  it("adds and removes a favorite on successive presses", async () => {
    const { result } = renderHook(useJournal);
    act(() => result.current.toggle("cards", "zvezdata"));
    await waitFor(() => expect(result.current.state.cards).toEqual(["zvezdata"]));
    act(() => result.current.toggle("cards", "zvezdata"));
    await waitFor(() => expect(result.current.state.cards).toEqual([]));
  });
});
