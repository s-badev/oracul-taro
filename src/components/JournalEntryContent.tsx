import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { PenLine, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TarotImage } from "@/components/TarotImage";
import { tarotBySlug } from "@/data/tarot";
import { useJournal, type Entry } from "@/lib/journal";

export function JournalEntryContent({ entry }: { entry: Entry }) {
  const { editEntry, saveDaily } = useJournal();
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(entry.type === "note" ? entry.text : entry.type === "daily" ? entry.answer : entry.question ?? "");
  const [evening, setEvening] = useState(entry.type === "daily" ? entry.eveningNote : "");
  const [saved, setSaved] = useState(false);
  const card = entry.type === "daily" ? tarotBySlug(entry.cardSlug) : undefined;
  return <div className="mt-3">
    {entry.type === "daily" && <>
      {card && <div className="mb-4 flex items-center gap-4"><div className="w-20 shrink-0"><TarotImage card={card} width={150} /></div><Link to="/taro/$slug" params={{ slug: card.slug }} className="font-display text-3xl text-primary">{card.name}</Link></div>}
      <p className="italic">{entry.question}</p>
      {!editing && <><p className="label-caps mt-4">Моят размисъл</p><p className="whitespace-pre-wrap">{entry.answer || "—"}</p><p className="label-caps mt-4">Вечерна бележка</p><p className="whitespace-pre-wrap">{entry.eveningNote || "—"}</p></>}
    </>}
    {entry.type === "note" && !editing && <p className="whitespace-pre-wrap leading-relaxed">{entry.text}</p>}
    {entry.type === "reading" && <>
      {entry.question && !editing && <p className="italic">„{entry.question}“</p>}
      <ul className="mt-3 divide-y divide-border">{entry.cards.map((c, i) => { const found = tarotBySlug(c.slug); return found && <li key={i} className="py-3"><p className="label-caps">{c.position}</p><Link to="/taro/$slug" params={{ slug: c.slug }} className="link-ink">{found.name}{c.reversed ? " (обр.)" : ""}</Link><p className="mt-1 text-sm text-muted-foreground">{c.reversed ? found.reversed : found.upright}</p></li>; })}</ul>
    </>}
    {editing ? <form className="mt-4" onSubmit={e => {
      e.preventDefault();
      if (entry.type === "daily") saveDaily({ ...entry, answer: text, eveningNote: evening });
      else if (entry.type === "note") editEntry({ ...entry, text });
      else editEntry({ ...entry, question: text });
      setEditing(false); setSaved(true);
    }}>
      <label className="label-caps" htmlFor={`edit-${entry.id}`}>{entry.type === "daily" ? "Моят размисъл" : entry.type === "note" ? "Бележка" : "Твоят въпрос"}</label>
      <textarea id={`edit-${entry.id}`} className="field mt-2" rows={3} value={text} onChange={e => setText(e.target.value)} />
      {entry.type === "daily" && <><label className="label-caps mt-4 block" htmlFor={`evening-${entry.id}`}>Вечерна бележка</label><textarea id={`evening-${entry.id}`} className="field mt-2" rows={2} value={evening} onChange={e => setEvening(e.target.value)} /></>}
      <div className="mt-3 flex flex-wrap gap-3"><Button variant="plain" size="plain" type="submit" className="btn-ink"><Save />Запази промените</Button><Button variant="plain" size="plain" type="button" className="btn-line" onClick={() => setEditing(false)}>Отказ</Button></div>
    </form> : <Button variant="plain" size="plain" className="link-ink mt-4" onClick={() => { setText(entry.type === "note" ? entry.text : entry.type === "daily" ? entry.answer : entry.question ?? ""); setEvening(entry.type === "daily" ? entry.eveningNote : ""); setEditing(true); setSaved(false); }}><PenLine />Редактирай</Button>}
    <p role="status" className="mt-2 text-sm text-gold">{saved ? "Промените са запазени." : ""}</p>
  </div>;
}
