import { useCallback, useEffect, useState } from "react";

export interface ReadingEntry {
  id: string;
  type: "reading";
  date: string;
  spread: string;
  question?: string | undefined;
  cards: { slug: string; position: string; reversed: boolean }[];
}
export interface NoteEntry { id: string; type: "note"; date: string; text: string }
export type Entry = ReadingEntry | NoteEntry;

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
    removeEntry: (id: string) => update((s) => ({ ...s, entries: s.entries.filter((e) => e.id !== id) })),
    restore: (snapshot: JournalState) => write(snapshot),
    toggle: (kind: "cards" | "stones", slug: string) =>
      update((s) => ({ ...s, [kind]: s[kind].includes(slug) ? s[kind].filter((x) => x !== slug) : [...s[kind], slug] })),
  };
}
