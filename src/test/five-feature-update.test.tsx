import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { ARTICLES, CATEGORIES } from "@/data/articles";
import { TAROT_SYMBOLS } from "@/data/tarot-symbols";
import { tarotBySlug } from "@/data/tarot";
import { SPREAD_TEMPLATES } from "@/data/spread-templates";
import { entryDateKey, upsertDaily, useJournal, type DailyEntry, type JournalState } from "@/lib/journal";

const daily: DailyEntry = { id: "morning", type: "daily", date: "2026-12-04T08:00:00.000Z", localDate: "2026-12-04", cardSlug: "glupakat", question: "Какво бих започнал/а?", answer: "Моята сутрин", eveningNote: "" };
afterEach(() => localStorage.clear());
describe("five-feature update rules", () => {
  it.each(["glupakat", "lunata", "magyosnikat"])("has three upright artwork coordinates for %s", slug => {
    expect(tarotBySlug(slug)).toBeDefined();
    expect(TAROT_SYMBOLS[slug]).toHaveLength(3);
    for (const point of TAROT_SYMBOLS[slug] ?? []) { expect(point.x).toBeGreaterThan(0); expect(point.x).toBeLessThan(1); expect(point.y).toBeGreaterThan(0); expect(point.y).toBeLessThan(1); }
  });
  it("saves morning and evening into one record per local date while retaining identity and legacy records", () => {
    const legacy: JournalState = { entries: [{ id: "old", type: "note", date: "2025-01-01T12:00:00.000Z", text: "Стара бележка" }], cards: ["glupakat"], stones: ["ametist"] };
    const morning = upsertDaily(legacy, daily);
    const evening = upsertDaily(morning, { ...daily, id: "evening", answer: "Редактиран размисъл", eveningNote: "Моята вечер" });
    expect(evening.entries.filter(e => e.type === "daily")).toEqual([{ ...daily, answer: "Редактиран размисъл", eveningNote: "Моята вечер" }]);
    expect(evening.entries).toContainEqual(legacy.entries[0]);
    expect(evening.cards).toEqual(["glupakat"]); expect(evening.stones).toEqual(["ametist"]);
    expect(upsertDaily(evening, { ...daily, id: "tomorrow", localDate: "2026-12-05" }).entries.filter(e=>e.type==="daily")).toHaveLength(2);
  });
  it("reads back morning and evening after the journal hook is reopened", async () => {
    const first=renderHook(useJournal);
    act(()=>first.result.current.saveDaily({ ...daily, eveningNote: "Вечер" }));
    first.unmount();
    const second=renderHook(useJournal);
    await waitFor(()=>expect(second.result.current.state.entries).toEqual([{ ...daily, eveningNote: "Вечер" }]));
  });
  it.each([
    ["decision", ["Какво знам", "Какво пропускам", "Каква стъпка мога да направя"]],
    ["relationships", ["Какво нося аз", "Какво има нужда от разговор", "Каква е разумната следваща стъпка"]],
    ["work", ["Какво работи", "Къде губя усилия", "Какво да пробвам следващо"]],
  ])("preserves the three specified positions for %s", (id,positions) => {
    expect(SPREAD_TEMPLATES.find(t=>t.id===id)?.positions).toEqual(positions);
  });
  it("uses the explicit local day for daily records and local timestamps for legacy entries",()=>{
    expect(entryDateKey({ ...daily, date: "2026-12-03T22:30:00Z" })).toBe("2026-12-04");
    expect(entryDateKey({id:"legacy",type:"note",date:new Date(2025,0,1,23,45).toISOString(),text:"Стара бележка"})).toBe("2025-01-01");
  });
});

it("keeps nine distinct credited covers and three articles per category", () => {
  expect(ARTICLES).toHaveLength(9);
  for (const category of CATEGORIES) expect(ARTICLES.filter(a=>a.category===category)).toHaveLength(3);
  expect(new Set(ARTICLES.map(a=>a.cover?.image ?? a.cover?.mark)).size).toBe(9);
  for (const article of ARTICLES) {
    expect(article.cover?.credit).toBeTruthy(); expect(article.cover?.alt).toBeTruthy();
    if (article.cover?.kind === "image") expect(new URL(article.cover.source ?? "").protocol).toBe("https:");
  }
});
