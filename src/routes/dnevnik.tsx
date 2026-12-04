import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Bookmark, CalendarDays, Download, GalleryHorizontalEnd, LockKeyhole } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AlmanacCardThumb, AlmanacEmpty, AlmanacSpotlights, SavedReadingDialog, SpreadThumbs, almanacDate } from "@/components/Almanac";
import { JournalCalendar } from "@/components/JournalCalendar";
import { CrystalPhoto } from "@/components/CrystalPhoto";
import { useJournal, type DailyEntry, type ReadingEntry } from "@/lib/journal";
import { useToday } from "@/lib/daily";
import { tarotBySlug } from "@/data/tarot";
import { crystalBySlug } from "@/data/crystals";
import { meta } from "@/lib/site";

export const Route = createFileRoute("/dnevnik")({
  head: () => ({ meta: meta("Моят алманах · Оракул", "Личен алманах в браузъра: завършени разклади, дневни карти и любими карти и кристали. Без регистрация.") }),
  component: Almanac,
});

type Section = "readings" | "daily" | "favorites";
type FavoriteFilter = "all" | "cards" | "stones";

function Almanac() {
  const today = useToday();
  const { state } = useJournal();
  const [section, setSection] = useState<Section>("readings");
  const [dailyView, setDailyView] = useState<"list" | "calendar">("list");
  const [favoriteFilter, setFavoriteFilter] = useState<FavoriteFilter>("all");
  const [selectedReading, setSelectedReading] = useState<ReadingEntry | null>(null);

  const readings = state.entries.filter((entry): entry is ReadingEntry => entry.type === "reading").sort((a, b) => Date.parse(b.date) - Date.parse(a.date));
  const days = state.entries.filter((entry): entry is DailyEntry => entry.type === "daily").sort((a, b) => b.localDate.localeCompare(a.localDate));
  const favoriteCards = state.cards.map(tarotBySlug).filter(card => card !== undefined);
  const favoriteStones = state.stones.map(crystalBySlug).filter(stone => stone !== undefined);
  const shownCards = favoriteFilter === "stones" ? [] : favoriteCards;
  const shownStones = favoriteFilter === "cards" ? [] : favoriteStones;

  const exportArchive = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `oracul-almanah-${new Date().toISOString().slice(0, 10)}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  return <div className="personal-almanac fade-up">
    <header className="almanac-heading"><div><p className="label-caps mb-3">Само в този браузър</p><h1>Моят алманах</h1><p>Разкладите, които си направил, картите, които си обърнал, и любимите ти кристали.</p></div></header>

    <AlmanacSpotlights daily={days[0]} reading={readings[0]} onOpenReading={setSelectedReading} />

    <Tabs value={section} onValueChange={value => setSection(value as Section)}>
      <TabsList className="almanac-tabs" aria-label="Секции на алманаха">
        <TabsTrigger value="readings" className="almanac-tab"><GalleryHorizontalEnd />Разклади</TabsTrigger>
        <TabsTrigger value="daily" className="almanac-tab"><CalendarDays />Карти на деня</TabsTrigger>
        <TabsTrigger value="favorites" className="almanac-tab"><Bookmark />Любими</TabsTrigger>
      </TabsList>

      <TabsContent value="readings" className="almanac-content">
        <h2>Разклади</h2>
        {!readings.length ? <AlmanacEmpty title="Още нямаш разклади" description="Завършените разклади ще се появяват тук автоматично." action="Направи разклад" to="/razkladi" /> : <div className="almanac-list">{readings.map(entry => <button type="button" className="almanac-list-row" key={entry.id} onClick={() => setSelectedReading(entry)}>
          <SpreadThumbs entry={entry} />
          <span className="almanac-row-copy"><strong>{entry.spread}</strong><time dateTime={entry.date}>{almanacDate(entry.date)}</time><span className="almanac-row-positions">{entry.cards.length === 10 ? "10 позиции" : entry.cards.map(card => card.position).join(" · ")}</span></span>
          <span className="almanac-row-icon" aria-hidden="true"><ArrowRight /></span>
        </button>)}</div>}
      </TabsContent>

      <TabsContent value="daily" className="almanac-content">
        <h2>Карти на деня</h2>
        <div className="almanac-options" role="group" aria-label="Изглед на картите"><Button variant="plain" size="plain" className="chip" data-active={dailyView === "list"} aria-pressed={dailyView === "list"} onClick={() => setDailyView("list")}>Списък</Button><Button variant="plain" size="plain" className="chip" data-active={dailyView === "calendar"} aria-pressed={dailyView === "calendar"} onClick={() => setDailyView("calendar")}>Календар</Button></div>
        {dailyView === "calendar" && today ? <JournalCalendar entries={days} today={today} /> : !days.length ? <AlmanacEmpty title="Картите ти ще се събират тук" description="Историята се попълва при първото обръщане на дневната карта." action="Обърни картата" to="/" /> : <div className="almanac-list">{days.map(entry => {
          const card = tarotBySlug(entry.cardSlug);
          return card ? <Link to="/taro/$slug" params={{ slug: card.slug }} className="almanac-list-row almanac-day-row" key={entry.id}><AlmanacCardThumb slug={card.slug} /><span className="almanac-row-copy"><strong>{card.name}</strong><time dateTime={entry.localDate}>{almanacDate(entry.localDate, true)}</time></span><span className="almanac-row-icon" aria-hidden="true"><ArrowRight /></span></Link> : null;
        })}</div>}
      </TabsContent>

      <TabsContent value="favorites" className="almanac-content">
        <h2>Любими</h2>
        <div className="almanac-options" role="group" aria-label="Вид любими"><Button variant="plain" size="plain" className="chip" data-active={favoriteFilter === "all"} aria-pressed={favoriteFilter === "all"} onClick={() => setFavoriteFilter("all")}>Всички</Button><Button variant="plain" size="plain" className="chip" data-active={favoriteFilter === "cards"} aria-pressed={favoriteFilter === "cards"} onClick={() => setFavoriteFilter("cards")}>Карти</Button><Button variant="plain" size="plain" className="chip" data-active={favoriteFilter === "stones"} aria-pressed={favoriteFilter === "stones"} onClick={() => setFavoriteFilter("stones")}>Кристали</Button></div>
        {shownCards.length + shownStones.length === 0 ? <AlmanacEmpty title="Още нямаш любими тук" description="Отвори профил и натисни „Добави в любими“." action={favoriteFilter === "stones" ? "Разгледай кристалите" : "Разгледай Таро"} to={favoriteFilter === "stones" ? "/kristali" : "/taro"} /> : <div className="almanac-favorites">
          {shownCards.map(card => <Link to="/taro/$slug" params={{ slug: card.slug }} className="almanac-favorite" key={card.slug}><span className="almanac-favorite-art"><AlmanacCardThumb slug={card.slug} /></span><span className="almanac-favorite-name">{card.name}</span><small>Таро карта</small></Link>)}
          {shownStones.map(stone => <Link to="/kristali/$slug" params={{ slug: stone.slug }} className="almanac-favorite" key={stone.slug}><CrystalPhoto crystal={stone} className="almanac-favorite-art" /><span className="almanac-favorite-name">{stone.name}</span><small>Кристал</small></Link>)}
        </div>}
      </TabsContent>
    </Tabs>

    <div className="almanac-bottom"><p><LockKeyhole />Запазва се в този браузър</p><Button variant="plain" size="plain" className="btn-line" onClick={exportArchive}><Download />Изтегли архив</Button></div>
    {selectedReading && <SavedReadingDialog entry={selectedReading} onClose={() => setSelectedReading(null)} />}
  </div>;
}
