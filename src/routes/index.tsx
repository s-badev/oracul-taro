import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { CalendarDays, RectangleVertical, GalleryHorizontalEnd, ArrowRight, Gem, Copy, Check, Sparkles, Compass, WandSparkles } from "lucide-react";
import { dailyPicks, dateKey, formatDateBg, useToday } from "@/lib/daily";
import { HeroDeck } from "@/components/HeroDeck";
import { FlipCard, CardBack } from "@/components/TarotImage";
import { CrystalPhoto } from "@/components/CrystalPhoto";
import { SectionHead } from "@/components/ornaments";
import { SpreadSymbol } from "@/components/SpreadSymbol";
import { Button } from "@/components/ui/button";
import { SPREADS } from "@/data/misc";
import { meta } from "@/lib/site";
import { useJournal } from "@/lib/journal";

export const Route = createFileRoute("/")({
  head: () => ({ meta: meta("Оракул — Днес в алманаха", "Карта на деня и кристал на деня: тих ежедневен ритуал за самонаблюдение с Таро и камъни.") }),
  component: Index,
});

function Index() {
  const today = useToday();
  const picks = today ? dailyPicks(today) : null;
  const [flipped, setFlipped] = useState(false);
  const [heroOpen, setHeroOpen] = useState(false);
  const [heroRevealed, setHeroRevealed] = useState(false);
  const [feedback, setFeedback] = useState("");
  const { recordDaily } = useJournal();
  const ritual = useRef<HTMLElement>(null);
  const day = today ? dateKey(today) : null;
  useEffect(() => { setFlipped(false); setHeroOpen(false); setHeroRevealed(false); setFeedback(""); }, [day]);
  const rememberDaily = () => {
    if (!picks || !today) return;
    const localDate = dateKey(today);
    setFlipped(true);
    recordDaily({ id: `daily-${localDate}`, type: "daily", date: new Date().toISOString(), localDate, cardSlug: picks.card.slug, question: picks.card.question, answer: "", eveningNote: "" });
  };
  const showHero = () => {
    if (!picks) return;
    setHeroOpen(true);
    setHeroRevealed(true);
    rememberDaily();
  };
  const reveal = () => {
    if (!picks) return;
    if (!heroRevealed) { showHero(); return; }
    setFlipped(true);
    ritual.current?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth", block: "start" });
  };
  const copy = async () => {
    if (!picks) return;
    try { await navigator.clipboard.writeText(picks.affirmation); setFeedback("Копирано"); }
    catch { setFeedback("Копирането не е достъпно. Опитай отново."); }
  };
  return (
    <div className="fade-up">
      <header className="almanac-hero">
        <div className="hero-copy">
          <p className="label-caps flex min-h-5 items-center gap-2"><CalendarDays className="h-4 w-4" strokeWidth={1.4} />{today ? formatDateBg(today) : "Оракул · Знаци за всеки ден"}</p>
          <h1>Днес в <em>алманаха</em></h1>
          <p>Една карта, един кристал и въпрос, с който да започнеш деня. За самонаблюдение, не за предсказание.</p>
          <div className="hero-actions">
            <Button asChild variant="plain" size="plain" className="btn-ink"><Link to="/gledane"><WandSparkles />Гледай ми на Таро</Link></Button>
            <Button variant="plain" size="plain" className="btn-line" onClick={reveal} disabled={!picks}><RectangleVertical />{heroRevealed ? "Виж тълкуването" : "Виж картата на деня"}</Button>
            <Button asChild variant="plain" size="plain" className="btn-line"><Link to="/razkladi"><GalleryHorizontalEnd />Избери разклад</Link></Button>
          </div>
        </div>
        <HeroDeck card={picks?.card ?? null} open={heroOpen} onToggle={() => { if (heroOpen) setHeroOpen(false); else showHero(); }} />
      </header>

      <section ref={ritual} className="home-section scroll-mt-24" aria-labelledby="ritual-title">
        <header className="section-head mb-5"><h2 id="ritual-title" className="text-4xl md:text-5xl">Дневен ритуал</h2><p className="mt-2 text-sm text-muted-foreground">Карта и кристал, които се сменят всеки ден.</p></header>
        <div className="grid items-start gap-4 md:grid-cols-2">
          <article className="frame daily-panel">
            <div className="art-stage">
              {picks ? <FlipCard card={picks.card} flipped={flipped} onFlip={rememberDaily} label="Обърни дневната карта" /> : <CardBack />}
            </div>
            <div className="daily-info" aria-live="polite">
              <p className="label-caps flex items-center gap-2"><RectangleVertical className="h-4 w-4" />Карта на деня</p>
              <h3>{picks && flipped ? picks.card.name : "Картата те чака"}</h3>
              {picks && flipped ? <>
                <p className="label-caps mb-1">Въпрос за размисъл</p><p>{picks.card.question}</p>
                <div className="mt-3 flex flex-wrap gap-x-2 gap-y-1 text-[11px] text-gold">{picks.card.keywords.map(k => <span key={k}>{k}</span>)}</div>
                <Link to="/taro/$slug" params={{ slug: picks.card.slug }} className="link-ink">Виж тълкуването <ArrowRight className="h-4 w-4" /></Link>
              </> : <><p>Един знак за деня и място за собствените ти мисли.</p><Button variant="plain" size="plain" className="link-ink p-0" onClick={rememberDaily} disabled={!picks}>Обърни картата <ArrowRight /></Button></>}
            </div>
          </article>
          <article className="frame daily-panel">
            <div className="art-stage">{picks && <CrystalPhoto crystal={picks.crystal} className="daily-gem" />}</div>
            <div className="daily-info">
              <p className="label-caps flex items-center gap-2"><Gem className="h-4 w-4" />Кристал на деня</p>
              <h3>{picks?.crystal.name ?? "Кристал за деня"}</h3>
              {picks && <><p>Традиционно се свързва с {picks.crystal.intentions.join(" и ")}.</p>
                <dl><div><dt>Чакра:</dt><dd>{picks.crystal.chakras.join(", ")}</dd></div><div><dt>Твърдост (Моос):</dt><dd>{picks.crystal.hardness}</dd></div></dl>
                {!picks.crystal.waterSafe && <p className="mt-2">⚠ Не потапяй във вода</p>}
                <Link to="/kristali/$slug" params={{ slug: picks.crystal.slug }} className="link-ink">Профил на кристала <ArrowRight className="h-4 w-4" /></Link>
              </>}
            </div>
          </article>
        </div>
        <div className="affirmation">
          <Sparkles className="h-6 w-6 shrink-0 text-gold" strokeWidth={1.4} />
          <div className="min-w-0 flex-1"><p className="label-caps">Утвърждение на деня</p><blockquote>{picks ? `„${picks.affirmation}“` : "\u00a0"}</blockquote><p role="status" className="mt-1 text-xs text-gold">{feedback}</p></div>
          <Button variant="outline" size="icon" onClick={copy} disabled={!picks} aria-label="Копирай утвърждението" title="Копирай утвърждението">{feedback === "Копирано" ? <Check /> : <Copy />}</Button>
        </div>
      </section>

      <section className="home-section">
        <SectionHead title="Избери разклад" sub="Започни с въпрос или изтегли карта без конкретна тема." />
        <div className="grid gap-4 md:grid-cols-3">{SPREADS.map(s => <Link key={s.id} to="/razkladi" search={{ s: s.id }} className="frame spread-tile">
          <div className="flex items-center justify-between text-gold"><SpreadSymbol id={s.id} /><span className="text-xs">{s.positions.length} {s.positions.length === 1 ? "карта" : "карти"}</span></div>
          <h3>{s.name}</h3><p>{s.desc}</p>
        </Link>)}</div>
      </section>
      <section className="quiz-band"><Compass className="h-9 w-9 shrink-0 text-gold" strokeWidth={1.3} /><div className="min-w-0 flex-1"><h2 className="text-4xl">Кой камък ти пасва днес?</h2><p className="mt-2 text-sm text-muted-foreground">Шест въпроса за това как се чувстваш и какво търсиш в момента.</p></div><Button asChild variant="plain" size="plain" className="btn-line"><Link to="/test">Започни теста <ArrowRight /></Link></Button></section>
    </div>
  );
}
