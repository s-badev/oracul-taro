import { Download, PenLine, Trash2, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useJournal, uid, type JournalState } from "@/lib/journal";
import { JournalCalendar } from "@/components/JournalCalendar";
import { JournalEntryContent } from "@/components/JournalEntryContent";
import { useToday } from "@/lib/daily";
import { tarotBySlug } from "@/data/tarot";
import { crystalBySlug } from "@/data/crystals";
import { PageHead } from "@/components/ornaments";
import { meta } from "@/lib/site";

export const Route = createFileRoute("/dnevnik")({
  validateSearch: (s: Record<string, unknown>): { prompt?: string } => typeof s["prompt"] === "string" ? { prompt: s["prompt"].slice(0, 1000) } : {},
  head: () => ({ meta: meta("Дневник · Оракул", "Личен дневник в браузъра: запазени разклади, бележки, отбелязани карти и камъни. Без регистрация.") }),
  component: Journal,
});

const fmt = (iso: string) => new Intl.DateTimeFormat("bg-BG", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(new Date(iso));

function Journal() {
  const today = useToday();
  const [view, setView] = useState("list");
  const { state, addEntry, removeEntry, restore, toggle } = useJournal();
  const { prompt } = Route.useSearch();
  const [text, setText] = useState(prompt ? prompt + "\n\n" : "");
  useEffect(() => { if (prompt) setText(prompt + "\n\n"); }, [prompt]);
  const [undo, setUndo] = useState<JournalState | null>(null);

  const withUndo = (fn: () => void) => { setUndo(state); fn(); setTimeout(() => setUndo(null), 6000); };

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `oracle-dnevnik-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <div>
      <PageHead kicker="Само в този браузър" title="Дневник" sub="Твоите разклади и мисли остават тук, на това устройство. Никой друг не ги вижда." />

      <form onSubmit={(e) => { e.preventDefault(); if (!text.trim()) return; addEntry({ id: uid(), type: "note", date: new Date().toISOString(), text: text.trim() }); setText(""); }} className="mx-auto max-w-2xl border-y border-border py-6">
        <label htmlFor="note" className="label-caps">Нова бележка</label>
        <textarea id="note" rows={4} className="field mt-2" placeholder="Какво забелязах днес…" value={text} onChange={(e) => setText(e.target.value)} />
        <div className="mt-3 flex flex-wrap justify-between gap-3">
          <Button variant="plain" size="plain" type="button" onClick={exportJson} className="link-ink"><Download />Експорт в JSON</Button>
          <Button variant="plain" size="plain" className="btn-ink"><PenLine />Запиши</Button>
        </div>
      </form>

      {undo && (
        <div role="status" className="font-ui fixed bottom-6 left-1/2 z-50 flex max-w-[calc(100vw_-_2rem)] -translate-x-1/2 items-center gap-4 border border-border bg-popover px-5 py-3 text-sm shadow-md">
          Изтрито.
          <Button variant="plain" size="plain" onClick={() => { restore(undo); setUndo(null); }} className="link-ink"><RotateCcw />Върни</Button>
        </div>
      )}

      <div className="mt-12 grid gap-10 md:grid-cols-[1fr_260px]">
        <section>
          <h2 className="border-b border-border pb-2 text-3xl text-foreground">Записи</h2>
          <div className="mt-4 flex gap-2" role="group" aria-label="Изглед на дневника"><Button variant="plain" size="plain" className="chip" data-active={view === "list"} aria-pressed={view === "list"} onClick={() => setView("list")}>Списък</Button><Button variant="plain" size="plain" className="chip" data-active={view === "calendar"} aria-pressed={view === "calendar"} onClick={() => setView("calendar")}>Календар</Button></div>
          {view === "calendar" && today && <JournalCalendar entries={state.entries} today={today} />}
          {view === "list" && <>
          {state.entries.length === 0 && <p className="mt-6 italic text-muted-foreground">Дневникът е празен. <Link to="/razkladi" className="link-ink">Направи първия разклад →</Link></p>}
          <ul className="divide-y divide-border">
            {state.entries.map((e) => (
              <li key={e.id} className="py-5 break-words">
                <div className="flex items-baseline justify-between gap-4">
                  <p className="label-caps">{e.type === "reading" ? e.spread : e.type === "daily" ? "Карта на деня" : "Бележка"} · {fmt(e.date)}</p>
                  <Button variant="plain" size="plain" onClick={() => withUndo(() => removeEntry(e.id))} className="font-ui text-xs text-muted-foreground hover:text-primary" aria-label="Изтрий записа"><Trash2 /></Button>
                </div>
                <JournalEntryContent entry={e} />
              </li>
            ))}
          </ul>
          </>}
        </section>
        <aside>
          <h2 className="border-b border-border pb-2 text-2xl text-foreground">Отбелязани карти</h2>
          <ul className="mt-3 space-y-1">
            {state.cards.length === 0 && <li className="text-sm italic text-muted-foreground">Няма.</li>}
            {state.cards.map((s) => { const c = tarotBySlug(s); return c && (
              <li key={s} className="flex justify-between text-sm"><Link to="/taro/$slug" params={{ slug: s }} className="link-ink">{c.roman} {c.name}</Link><Button variant="plain" size="plain" onClick={() => withUndo(() => toggle("cards", s))} aria-label={`Премахни ${c.name}`} className="text-muted-foreground hover:text-primary">×</Button></li>
            ); })}
          </ul>
          <h2 className="mt-8 border-b border-border pb-2 text-2xl text-foreground">Отбелязани камъни</h2>
          <ul className="mt-3 space-y-1">
            {state.stones.length === 0 && <li className="text-sm italic text-muted-foreground">Няма.</li>}
            {state.stones.map((s) => { const c = crystalBySlug(s); return c && (
              <li key={s} className="flex justify-between text-sm"><Link to="/kristali/$slug" params={{ slug: s }} className="link-ink">{c.name}</Link><Button variant="plain" size="plain" onClick={() => withUndo(() => toggle("stones", s))} aria-label={`Премахни ${c.name}`} className="text-muted-foreground hover:text-primary">×</Button></li>
            ); })}
          </ul>
        </aside>
      </div>
    </div>
  );
}
