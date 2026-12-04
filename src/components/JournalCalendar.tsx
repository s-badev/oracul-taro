import { useState } from "react";
import { addMonths, startOfMonth, startOfWeek, addDays, format, isSameMonth } from "date-fns";
import { bg } from "date-fns/locale";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { JournalEntryContent } from "@/components/JournalEntryContent";
import { cardImage, tarotBySlug } from "@/data/tarot";
import { dateKey } from "@/lib/daily";
import { entryDateKey, type Entry } from "@/lib/journal";

export function JournalCalendar({ entries, today }: { entries: Entry[]; today: Date }) {
  const [month, setMonth] = useState(startOfMonth(today));
  const [selected, setSelected] = useState(dateKey(today));
  const start = startOfWeek(month, { weekStartsOn: 1 });
  const selectedEntries = entries.filter(e => entryDateKey(e) === selected);
  return <section className="mt-5">
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <h3 className="text-3xl">{format(month, "LLLL yyyy", { locale: bg })}</h3>
      <div className="flex items-center gap-2"><Button variant="outline" size="icon" aria-label="Предишен месец" title="Предишен месец" onClick={() => setMonth(addMonths(month,-1))}><ChevronLeft /></Button><Button variant="plain" size="plain" className="chip" onClick={() => { setMonth(startOfMonth(today)); setSelected(dateKey(today)); }}>Днес</Button><Button variant="outline" size="icon" aria-label="Следващ месец" title="Следващ месец" onClick={() => setMonth(addMonths(month,1))}><ChevronRight /></Button></div>
    </div>
    <div className="journal-calendar" role="group" aria-label="Календар на дневника">
      {["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Нд"].map(d => <div key={d} className="calendar-weekday">{d}</div>)}
      {Array.from({ length:42 }, (_,i) => {
        const day=addDays(start,i), key=dateKey(day), saved=entries.filter(e => entryDateKey(e)===key);
        const daily=saved.find(e=>e.type==="daily");
        const card=daily?.type==="daily" ? tarotBySlug(daily.cardSlug) : undefined;
        return <Button key={key} variant="plain" size="plain" className="calendar-day" data-outside={!isSameMonth(day,month)} data-today={key===dateKey(today)} aria-pressed={key===selected} aria-label={`${format(day,"d MMMM yyyy",{locale:bg})}, ${saved.length} записа`} onClick={()=>setSelected(key)}><span>{day.getDate()}</span>{card && <img src={cardImage(card,100)} alt={card.name} loading="lazy" />}{saved.some(e=>e.type!=="daily") && <span className="calendar-indicator" aria-hidden="true" />}</Button>;
      })}
    </div>
    <h3 className="mt-7 text-3xl">{format(new Date(selected+"T12:00:00"),"d MMMM yyyy",{locale:bg})}</h3>
    {!selectedEntries.length && <p className="mt-4 italic text-muted-foreground">Няма записи за тази дата</p>}
    <ul className="divide-y divide-border">{selectedEntries.map(e=><li key={e.id} className="py-5"><p className="label-caps">{e.type==="daily" ? "Карта на деня" : e.type==="reading" ? e.spread : "Бележка"}</p><JournalEntryContent entry={e} /></li>)}</ul>
  </section>;
}
