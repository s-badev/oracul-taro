import { useEffect, useState } from "react";
import { Save, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { dateKey } from "@/lib/daily";
import { uid, useJournal, type DailyEntry } from "@/lib/journal";
import type { TarotCard } from "@/data/tarot";

export function DailyReflection({ card, today }: { card: TarotCard; today: Date }) {
  const { state, saveDaily } = useJournal();
  const localDate = dateKey(today);
  const existing = state.entries.find((e): e is DailyEntry => e.type === "daily" && e.localDate === localDate);
  const [answer, setAnswer] = useState("");
  const [eveningNote, setEveningNote] = useState("");
  const [saved, setSaved] = useState(false);
  useEffect(() => { setAnswer(existing?.answer ?? ""); setEveningNote(existing?.eveningNote ?? ""); }, [existing?.id, localDate]);
  return <form className="mt-5 border-t border-border pt-4" onSubmit={e => {
    e.preventDefault();
    saveDaily({ id: existing?.id ?? uid(), type: "daily", date: existing?.date ?? new Date().toISOString(), localDate, cardSlug: existing?.cardSlug ?? card.slug, question: existing?.question ?? card.question, answer, eveningNote });
    setSaved(true);
  }}>
    <label htmlFor="daily-answer" className="label-caps">Моят размисъл (по желание)</label>
    <textarea id="daily-answer" className="field mt-2" rows={3} value={answer} onChange={e => { setAnswer(e.target.value); setSaved(false); }} />
    <label htmlFor="daily-evening" className="label-caps mt-4 block">Вечерна бележка</label>
    <textarea id="daily-evening" className="field mt-2" rows={2} value={eveningNote} onChange={e => { setEveningNote(e.target.value); setSaved(false); }} />
    <Button variant="plain" size="plain" className="btn-ink mt-3" type="submit">{saved ? <Check /> : <Save />}Запази в дневника</Button>
    <p role="status" className="mt-2 text-sm text-gold">{saved ? "Размисълът и вечерната бележка са запазени." : ""}</p>
  </form>;
}
