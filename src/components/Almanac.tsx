import * as Dialog from "@radix-ui/react-dialog";
import { Link } from "@tanstack/react-router";
import { ArrowRight, GalleryHorizontalEnd, Sun, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CardBack, TarotImage } from "@/components/TarotImage";
import { tarotBySlug } from "@/data/tarot";
import type { DailyEntry, ReadingEntry } from "@/lib/journal";
import { SEVEN_READING_SPREAD } from "@/lib/tarot-reading";

const longDate = new Intl.DateTimeFormat("bg-BG", { day: "numeric", month: "long", year: "numeric" });
const shortDate = new Intl.DateTimeFormat("bg-BG", { day: "numeric", month: "short", year: "numeric" });

export function almanacDate(value: string, daily = false) {
  return (daily ? longDate : shortDate).format(daily ? new Date(`${value}T12:00:00`) : new Date(value));
}

export function AlmanacCardThumb({ slug, reversed = false }: { slug: string; reversed?: boolean }) {
  const card = tarotBySlug(slug);
  if (!card) return null;
  return <span className={`almanac-card-art ${reversed ? "is-reversed" : ""}`} aria-hidden="true"><TarotImage card={card} reversed={reversed} width={180} /></span>;
}

export function SpreadThumbs({ entry, fanned = false }: { entry: ReadingEntry; fanned?: boolean }) {
  // The list row shows all seven cards of a seven-card reading; every other spread and the fanned spotlight show three.
  const seven = !fanned && entry.spread === SEVEN_READING_SPREAD;
  return <span className={`almanac-spread-art ${fanned ? "is-fanned" : ""} ${seven ? "is-seven" : ""}`} aria-hidden="true">
    {entry.cards.filter(draw => tarotBySlug(draw.slug)).slice(0, seven ? 7 : 3).map((draw, index) => <AlmanacCardThumb key={`${draw.slug}-${index}`} slug={draw.slug} reversed={draw.reversed} />)}
  </span>;
}

export function AlmanacEmpty({ title, description, action, to }: { title: string; description: string; action: string; to: "/" | "/razkladi" | "/taro" | "/kristali" }) {
  return <div className="almanac-empty"><h3>{title}</h3><p>{description}</p><Button asChild variant="plain" size="plain" className="btn-line"><Link to={to}>{action}<ArrowRight /></Link></Button></div>;
}

export function AlmanacSpotlights({ daily, reading, onOpenReading }: { daily: DailyEntry | undefined; reading: ReadingEntry | undefined; onOpenReading: (entry: ReadingEntry) => void }) {
  const dailyCard = daily ? tarotBySlug(daily.cardSlug) : undefined;
  return <div className="almanac-spotlights">
    <article className="almanac-spotlight">
      <div className="almanac-spot-copy">
        <p className="almanac-spot-label"><Sun />Последна дневна карта</p>
        <h2>{dailyCard?.name ?? "Карта на деня"}</h2>
        <p>{daily && dailyCard ? <time dateTime={daily.localDate}>{almanacDate(daily.localDate, true)}</time> : "Отвори картата, за да започнеш своята история."}</p>
        {dailyCard ? <Button asChild variant="plain" size="plain" className="almanac-spot-link"><Link to="/taro/$slug" params={{ slug: dailyCard.slug }}>Виж тълкуването<ArrowRight /></Link></Button> : <Button asChild variant="plain" size="plain" className="almanac-spot-link"><Link to="/">Обърни картата<ArrowRight /></Link></Button>}
      </div>
      <div className="almanac-spot-figure" aria-hidden="true">{dailyCard ? <AlmanacCardThumb slug={dailyCard.slug} /> : <span className="almanac-card-art"><CardBack /></span>}</div>
    </article>
    <article className="almanac-spotlight almanac-reading-spotlight">
      <div className="almanac-spot-copy">
        <p className="almanac-spot-label"><GalleryHorizontalEnd />Последен разклад</p>
        <h2>{reading?.spread ?? "Първи разклад"}</h2>
        <p>{reading ? <time dateTime={reading.date}>{almanacDate(reading.date)}</time> : "Избери подредба и обърни картите."}</p>
        {reading ? <Button variant="plain" size="plain" className="almanac-spot-link" onClick={() => onOpenReading(reading)}>Отвори разклада<ArrowRight /></Button> : <Button asChild variant="plain" size="plain" className="almanac-spot-link"><Link to="/razkladi">Избери разклад<ArrowRight /></Link></Button>}
      </div>
      <div className="almanac-spot-figure" aria-hidden="true">{reading ? <SpreadThumbs entry={reading} fanned /> : <span className="almanac-card-art"><CardBack /></span>}</div>
    </article>
  </div>;
}

export function SavedReadingDialog({ entry, onClose }: { entry: ReadingEntry; onClose: () => void }) {
  return <Dialog.Root open onOpenChange={open => { if (!open) onClose(); }}>
    <Dialog.Portal>
      <Dialog.Overlay className="almanac-dialog-overlay" />
      <Dialog.Content className="almanac-dialog" aria-describedby="saved-reading-description">
        <div className="almanac-dialog-head">
          <div><p className="label-caps">{almanacDate(entry.date)}</p><Dialog.Title>{entry.spread}</Dialog.Title></div>
          <Dialog.Close className="btn-line almanac-dialog-close"><X />Затвори</Dialog.Close>
        </div>
        <Dialog.Description id="saved-reading-description">Запазените карти, позиции и тълкувания от този разклад.</Dialog.Description>
        {entry.question && <p className="almanac-saved-question">„{entry.question}“</p>}
        <div className="almanac-saved-items">
          {entry.cards.map((draw, index) => {
            const card = tarotBySlug(draw.slug);
            if (!card) return null;
            return <article className="almanac-saved-card" key={`${draw.slug}-${index}`}>
              <AlmanacCardThumb slug={draw.slug} reversed={draw.reversed} />
              <div><p className="almanac-saved-position">{index + 1}. {draw.position} · {draw.reversed ? "Обърната" : "Изправена"}</p><h3><Link to="/taro/$slug" params={{ slug: card.slug }}>{card.name}</Link></h3><p>{draw.reversed ? card.reversed : card.upright}</p></div>
            </article>;
          })}
        </div>
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>;
}
