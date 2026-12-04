import { useState } from "react";
import { PenLine, Bookmark, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { tarotBySlug, TAROT } from "@/data/tarot";
import { crystalBySlug } from "@/data/crystals";
import { TarotSymbols } from "@/components/TarotSymbols";
import { TarotImage } from "@/components/TarotImage";
import { CrystalPhoto } from "@/components/CrystalPhoto";
import { useJournal } from "@/lib/journal";
import { meta } from "@/lib/site";

export const Route = createFileRoute("/taro/$slug")({
  loader: ({ params }) => {
    const card = tarotBySlug(params.slug);
    if (!card) throw notFound();
    return { card };
  },
  head: ({ loaderData }) => ({
    meta: loaderData
      ? meta(`${loaderData.card.roman} ${loaderData.card.name} — Таро · Оракул`, loaderData.card.upright)
      : [{ title: "Картата не е намерена · Оракул" }, { name: "robots", content: "noindex" }],
  }),
  notFoundComponent: () => <p className="text-center italic">Тази карта не е в колодата. <Link to="/taro" className="link-ink">Към Таро</Link></p>,
  component: CardPage,
});

function CardPage() {
  const { card } = Route.useLoaderData();
  const stone = crystalBySlug(card.crystal);
  const { state, toggle } = useJournal();
  const [reversed, setReversed] = useState(false);
  const saved = state.cards.includes(card.slug);
  const prev = TAROT[(card.n + 21) % 22] ?? card;
  const next = TAROT[(card.n + 1) % 22] ?? card;
  return (
    <article className="fade-up">
      <Link to="/taro" className="link-ink">← Всички карти</Link>
      <div className="mt-6 grid gap-10 md:grid-cols-[minmax(0,280px)_minmax(0,1fr)]">
        <div className="tarot-detail-art mx-auto w-56 scroll-mt-24 md:w-full"><TarotImage card={card} reversed={reversed} width={500} loading="eager" /></div>
        <div>
          <p className="font-display text-3xl text-primary">{card.roman}</p>
          <h1 className="text-5xl text-foreground md:text-6xl">{card.name}</h1>
          <p className="font-ui mt-3 text-xs tracking-[0.12em] text-gold">{card.keywords.join(" · ").toUpperCase()}</p>
          <dl className="font-ui mt-5 flex flex-wrap gap-x-8 gap-y-3 text-sm">
            <div><dt className="text-xs text-muted-foreground">Стихия</dt><dd>{card.element}</dd></div>
            <div><dt className="text-xs text-muted-foreground">Астрология</dt><dd>{card.astro}</dd></div>
          </dl>
          <section className="mt-7 border-t border-border pt-5">
            <div className="mb-5 flex gap-2" role="group" aria-label="Положение на картата">
              <Button variant="plain" size="plain" className="chip" data-active={!reversed} aria-pressed={!reversed} onClick={() => setReversed(false)}>Изправена</Button>
              <Button variant="plain" size="plain" className="chip" data-active={reversed} aria-pressed={reversed} onClick={() => setReversed(true)}>Обърната</Button>
            </div>
            <h2 className="text-3xl">{reversed ? "Обърната" : "Изправена"}</h2>
            <p className="mt-3 leading-relaxed text-muted-foreground" aria-live="polite">{reversed ? card.reversed : card.upright}</p>
          </section>
          <blockquote className="mt-8 border-l-2 border-primary pl-5">
            <p className="label-caps">Въпрос за размисъл</p>
            <p className="font-display mt-2 text-2xl italic text-foreground">{card.question}</p>
          </blockquote>
          <Button asChild variant="plain" size="plain" className="btn-ink mt-5"><Link to="/dnevnik" search={{ prompt: card.question }}><PenLine />Запиши размисъл</Link></Button>
          {stone && (
            <Link to="/kristali/$slug" params={{ slug: stone.slug }} className="mt-8 flex border-y border-border items-center gap-4 p-4 hover:bg-secondary">
              <CrystalPhoto crystal={stone} className="h-16 w-16 shrink-0" />
              <div className="min-w-0">
                <p className="label-caps">Препоръчан камък</p>
                <p className="font-display text-2xl text-foreground">{stone.name}</p>
              </div>
            </Link>
          )}
          <Button variant="plain" size="plain" onClick={() => toggle("cards", card.slug)} className="btn-line mt-6">{saved ? <Check /> : <Bookmark />}{saved ? "В дневника" : "Отбележи в дневника"}</Button>
        </div>
      </div>
      <TarotSymbols key={card.slug} card={card} />
      <nav className="font-ui mt-12 grid grid-cols-2 gap-4 border-t border-border pt-5 text-sm md:flex md:justify-between">
        <Link to="/taro/$slug" params={{ slug: prev.slug }} className="link-ink">← {prev.roman} {prev.name}</Link>
        <Link to="/taro/$slug" params={{ slug: next.slug }} className="link-ink text-right">{next.roman} {next.name} →</Link>
      </nav>
    </article>
  );
}
