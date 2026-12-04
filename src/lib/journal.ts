import { useCallback, useEffect, useState } from "react";
import { dateKey } from "@/lib/daily";

export interface ReadingEntry {
  id: string;
  type: "reading";
  date: string;
  spread: string;
  question?: string | undefined;
  templateId?: string;
  cards: { slug: string; position: string; reversed: boolean }[];
}
export interface NoteEntry { id: string; type: "note"; date: string; text: string }
export interface DailyEntry {
  id: string;
  type: "daily";
  date: string;
  localDate: string;
  cardSlug: string;
  question: string;
  answer: string;
  eveningNote: string;
}
export type Entry = ReadingEntry | NoteEntry | DailyEntry;

export function entryDateKey(entry: Entry) {
  return entry.type === "daily" ? entry.localDate : dateKey(new Date(entry.date));
}

export function upsertDaily(state: JournalState, entry: DailyEntry): JournalState {
  const existing = state.entries.find(e => e.type === "daily" && e.localDate === entry.localDate);
  const saved = existing?.type === "daily" ? { ...entry, id: existing.id, date: existing.date } : entry;
  return { ...state, entries: [saved, ...state.entries.filter(e => !(e.type === "daily" && e.localDate === entry.localDate))] };
}

export function recordDailyOnce(state: JournalState, entry: DailyEntry): JournalState {
  if (state.entries.some(e => e.type === "daily" && e.localDate === entry.localDate)) return state;
  return { ...state, entries: [entry, ...state.entries] };
}

export function saveReadingOnce(state: JournalState, entry: ReadingEntry): JournalState {
  if (state.entries.some(e => e.id === entry.id)) return state;
  return { ...state, entries: [entry, ...state.entries] };
}

export interface JournalState {
  entries: Entry[];
  cards: string[];
  stones: string[];
}

const KEY = "oracle-journal-v1";
const EVT = "oracle-journal-change";
const empty: JournalState = { entries: [], cards: [], stones: [] };

function read(): JournalState {
  if (typeof window === "undefined") return empty;
  try {
    return { ...empty, ...JSON.parse(localStorage.getItem(KEY) || "{}") };
  } catch {
    return empty;
  }
}

function write(s: JournalState) {
  localStorage.setItem(KEY, JSON.stringify(s));
  window.dispatchEvent(new Event(EVT));
}

export function uid() {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

export function useJournal() {
  const [state, setState] = useState<JournalState>(empty);
  useEffect(() => {
    const sync = () => setState(read());
    sync();
    window.addEventListener(EVT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(EVT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const update = useCallback((fn: (s: JournalState) => JournalState) => write(fn(read())), []);

  return {
    state,
    addEntry: (e: Entry) => update((s) => ({ ...s, entries: [e, ...s.entries] })),
    saveDaily: (e: DailyEntry) => update(s => upsertDaily(s, e)),
    recordDaily: (e: DailyEntry) => update(s => recordDailyOnce(s, e)),
    saveReading: (e: ReadingEntry) => update(s => saveReadingOnce(s, e)),
    editEntry: (e: Entry) => update(s => ({ ...s, entries: s.entries.map(old => old.id === e.id ? e : old) })),
    removeEntry: (id: string) => update((s) => ({ ...s, entries: s.entries.filter((e) => e.id !== id) })),
    restore: (snapshot: JournalState) => write(snapshot),
    toggle: (kind: "cards" | "stones", slug: string) =>
      update((s) => ({ ...s, [kind]: s[kind].includes(slug) ? s[kind].filter((x) => x !== slug) : [...s[kind], slug] })),
  };
}
