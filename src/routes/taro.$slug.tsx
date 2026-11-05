import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { tarotBySlug, TAROT } from "@/data/tarot";
import { crystalBySlug } from "@/data/crystals";
import { TarotImage } from "@/components/TarotImage";
import { GemSvg } from "@/components/GemSvg";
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
  const saved = state.cards.includes(card.slug);
  const prev = TAROT[(card.n + 21) % 22]!;
  const next = TAROT[(card.n + 1) % 22]!;
  return (
    <article className="fade-up">
      <Link to="/taro" className="link-ink">← Всички карти</Link>
      <div className="mt-6 grid gap-10 md:grid-cols-[minmax(0,280px)_1fr]">
        <div className="mx-auto w-56 md:w-full"><TarotImage card={card} width={500} /></div>
        <div>
          <p className="font-display text-3xl text-primary">{card.roman}</p>
          <h1 className="text-5xl text-foreground md:text-6xl">{card.name}</h1>
          <p className="font-ui mt-3 text-xs tracking-[0.12em] text-gold">{card.keywords.join(" · ").toUpperCase()}</p>
          <dl className="font-ui mt-5 flex gap-8 text-sm">
            <div><dt className="text-xs text-muted-foreground">Стихия</dt><dd>{card.element}</dd></div>
            <div><dt className="text-xs text-muted-foreground">Астрология</dt><dd>{card.astro}</dd></div>
          </dl>
          <div className="mt-8 grid gap-6 border-t border-border pt-6 md:grid-cols-2">
            <section>
              <h2 className="text-2xl text-foreground">Изправена</h2>
              <p className="drop-cap mt-2 leading-relaxed">{card.upright}</p>
            </section>
            <section>
              <h2 className="text-2xl text-foreground">Обърната</h2>
              <p className="mt-2 leading-relaxed text-muted-foreground">{card.reversed}</p>
            </section>
          </div>
          <blockquote className="mt-8 border-l-2 border-primary pl-5">
            <p className="label-caps">Въпрос за размисъл</p>
            <p className="font-display mt-2 text-2xl italic text-foreground">{card.question}</p>
          </blockquote>
          {stone && (
            <Link to="/kristali/$slug" params={{ slug: stone.slug }} className="frame mt-8 flex items-center gap-4 p-4 hover:bg-secondary">
              <GemSvg crystal={stone} className="h-16 w-16 shrink-0" />
              <div>
                <p className="label-caps">Препоръчан камък</p>
                <p className="font-display text-2xl text-foreground">{stone.name}</p>
              </div>
            </Link>
          )}
          <button onClick={() => toggle("cards", card.slug)} className="btn-line mt-6">{saved ? "✓ В дневника" : "Отбележи в дневника"}</button>
        </div>
      </div>
      <nav className="font-ui mt-12 flex justify-between border-t border-border pt-5 text-sm">
        <Link to="/taro/$slug" params={{ slug: prev.slug }} className="link-ink">← {prev.roman} {prev.name}</Link>
        <Link to="/taro/$slug" params={{ slug: next.slug }} className="link-ink">{next.roman} {next.name} →</Link>
      </nav>
    </article>
  );
}
