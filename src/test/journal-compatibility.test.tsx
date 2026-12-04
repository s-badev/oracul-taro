import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { useJournal, type JournalState } from "@/lib/journal";

afterEach(() => localStorage.clear());

it("preserves existing entries and bookmarks when adding a reflection", async () => {
  const existing: JournalState = {
    entries: [{ id: "old-note", type: "note", date: "2025-01-01T12:00:00.000Z", text: "Стар размисъл" }],
    cards: ["glupakat"], stones: ["ametist"],
  };
  localStorage.setItem("oracle-journal-v1", JSON.stringify(existing));
  const { result } = renderHook(useJournal);
  await waitFor(() => expect(result.current.state).toEqual(existing));
  act(() => result.current.addEntry({ id: "new-note", type: "note", date: "2026-12-04T12:00:00.000Z", text: "Нов размисъл" }));
  const stored = JSON.parse(localStorage.getItem("oracle-journal-v1") ?? "null") as JournalState;
  expect(stored.entries).toHaveLength(2);
  expect(stored.entries[1]).toEqual(existing.entries[0]);
  expect(stored.cards).toEqual(["glupakat"]);
  expect(stored.stones).toEqual(["ametist"]);
});