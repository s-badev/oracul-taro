import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { addMonths, format, startOfMonth } from "date-fns";
import { bg } from "date-fns/locale";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AlmanacCardThumb } from "@/components/Almanac";
import { tarotBySlug } from "@/data/tarot";
import { dateKey } from "@/lib/daily";
import type { DailyEntry } from "@/lib/journal";

export function JournalCalendar({ entries, today }: { entries: DailyEntry[]; today: Date }) {
  const [month, setMonth] = useState(startOfMonth(today));
  const offset = (month.getDay() + 6) % 7;
  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const slots = Math.ceil((offset + daysInMonth) / 7) * 7;
  const monthName = format(month, "LLLL yyyy", { locale: bg }).replace(/^./u, letter => letter.toLocaleUpperCase("bg-BG"));

  return <div className="almanac-calendar">
    <div className="almanac-calendar-header">
      <Button variant="outline" size="icon" aria-label="Предишен месец" title="Предишен месец" onClick={() => setMonth(addMonths(month, -1))}><ChevronLeft /></Button>
      <h3 aria-live="polite">{monthName}</h3>
      <Button variant="outline" size="icon" aria-label="Следващ месец" title="Следващ месец" onClick={() => setMonth(addMonths(month, 1))}><ChevronRight /></Button>
    </div>
    <div className="almanac-calendar-grid">
      {["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Нд"].map(day => <span className="almanac-weekday" key={day}>{day}</span>)}
      {Array.from({ length: slots }, (_, index) => {
        const day = index - offset + 1;
        if (day < 1 || day > daysInMonth) return <span className="almanac-calendar-outside" aria-hidden="true" key={`empty-${index}`} />;
        const date = new Date(month.getFullYear(), month.getMonth(), day, 12);
        const key = dateKey(date);
        const entry = entries.find(item => item.localDate === key);
        const card = entry ? tarotBySlug(entry.cardSlug) : undefined;
        const current = key === dateKey(today) ? "date" as const : undefined;
        if (!entry || !card) return <span className="almanac-calendar-day" aria-current={current} key={key}>{day}</span>;
        return <Link to="/taro/$slug" params={{ slug: card.slug }} className="almanac-calendar-day has-card" aria-current={current} aria-label={`${format(date, "d MMMM yyyy", { locale: bg })}, ${card.name}`} key={key}><span>{day}</span><AlmanacCardThumb slug={card.slug} /></Link>;
      })}
    </div>
  </div>;
}
