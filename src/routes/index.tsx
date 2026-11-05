import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { dailyPicks, formatDateBg, useToday } from "@/lib/daily";
import { FlipCard, CardBack } from "@/components/TarotImage";
import { GemSvg } from "@/components/GemSvg";
import { Rule, SectionHead } from "@/components/ornaments";
import { CRYSTALS } from "@/data/crystals";
import { SPREADS } from "@/data/misc";
import { meta } from "@/lib/site";

export const Route = createFileRoute("/")({
  head: () => ({ meta: meta("Оракул — Днес в алманаха", "Карта на деня и кристал на деня: тих ежедневен ритуал за самонаблюдение с Таро и камъни.") }),
  component: Index,
});

function Index() {
  const today = useToday();
  const picks = today ? dailyPicks(today) : null;
  const [flipped, setFlipped] = useState(false);
  useEffect(() => setFlipped(false), [picks?.card.slug]);

  return (
    <div>
      <header className="fade-up text-center">
        <p className="label-caps min-h-4">{today ? formatDateBg(today) : "\u00a0"}</p>
        <h1 className="mt-4 text-5xl text-foreground md:text-7xl">Днес в алманаха</h1>
        <p className="mx-auto mt-4 max-w-xl text-lg italic text-muted-foreground">
          „Една карта и един камък за деня — за самонаблюдение, не за предсказание.“
        </p>
      </header>

      <Rule />

      <section className="grid gap-8 md:grid-cols-2">
        <article className="frame p-6 md:p-8">
          <p className="label-caps text-center">Карта на деня</p>
          <div className="mx-auto mt-6 w-44 md:w-52">
            {picks ? (
              <FlipCard card={picks.card} flipped={flipped} onFlip={() => setFlipped(true)} label="Обърни картата на деня" />
            ) : (
              <CardBack />
            )}
          </div>
          {!flipped && <p className="font-ui mt-4 text-center text-xs text-muted-foreground">Докосни картата, за да я обърнеш</p>}
          {picks && flipped && (
            <div className="fade-up mt-6 text-center">
              <p className="font-display text-xl text-primary">{picks.card.roman}</p>
              <h2 className="text-3xl text-foreground">{picks.card.name}</h2>
              <p className="font-ui mt-2 text-xs tracking-wide text-gold">{picks.card.keywords.join(" · ")}</p>
              <p className="mt-4 text-[0.95rem] leading-relaxed">{picks.card.upright}</p>
              <Link to="/taro/$slug" params={{ slug: picks.card.slug }} className="link-ink mt-5 inline-block">Към картата →</Link>
            </div>
          )}
        </article>

        <article className="frame p-6 md:p-8">
          <p className="label-caps text-center">Кристал на деня</p>
          {picks ? (
            <div className="text-center">
              <GemSvg crystal={picks.crystal} className="mx-auto mt-6 h-40 w-40 md:h-48 md:w-48" />
              <h2 className="mt-4 text-3xl text-foreground">{picks.crystal.name}</h2>
              <dl className="font-ui mx-auto mt-4 grid max-w-xs grid-cols-3 gap-2 text-xs">
                <div><dt className="text-muted-foreground">Чакра</dt><dd className="mt-1">{picks.crystal.chakras[0]}</dd></div>
                <div><dt className="text-muted-foreground">Намерение</dt><dd className="mt-1">{picks.crystal.intentions[0]}</dd></div>
                <div><dt className="text-muted-foreground">Твърдост</dt><dd className="mt-1">{picks.crystal.hardness}</dd></div>
              </dl>
              <p className="mt-4 text-[0.95rem] leading-relaxed">{picks.crystal.description}</p>
              <p className={`font-ui mt-3 text-xs ${picks.crystal.waterSafe ? "text-muted-foreground" : "text-primary"}`}>
                {picks.crystal.waterSafe ? "Може да се изплаква с вода." : "⚠ Не потапяй във вода"}
              </p>
              <Link to="/kristali/$slug" params={{ slug: picks.crystal.slug }} className="link-ink mt-5 inline-block">Към камъка →</Link>
            </div>
          ) : (
            <div className="h-80" />
          )}
        </article>
      </section>

      <section className="mx-auto my-16 max-w-3xl text-center">
        <p className="label-caps">Утвърждение на деня</p>
        <blockquote className="font-display mt-5 text-3xl italic leading-snug text-foreground md:text-5xl">
          {picks ? `„${picks.affirmation}“` : "\u00a0"}
        </blockquote>
      </section>

      <Rule />

      <section>
        <SectionHead kicker="Разклади" title="Задай своя въпрос" sub="Три начина да разгърнеш картите — от един знак до цяла история." />
        <div className="grid border-t border-border md:grid-cols-3">
          {SPREADS.map((s) => (
            <Link key={s.id} to="/razkladi" search={{ s: s.id }} className="group border-b border-border p-6 transition-colors hover:bg-secondary md:border-r md:last:border-r-0">
              <span className="font-display text-5xl text-gold-soft">{s.num}</span>
              <h3 className="mt-2 text-2xl text-foreground group-hover:text-primary">{s.name}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{s.desc}</p>
            </Link>
          ))}
        </div>
      </section>

      <Rule />

      <section>
        <SectionHead kicker="Кристали" title="Камъни за практика" />
        <div className="grid grid-cols-2 gap-px border border-border bg-border sm:grid-cols-3">
          {CRYSTALS.slice(0, 6).map((c) => (
            <Link key={c.slug} to="/kristali/$slug" params={{ slug: c.slug }} className="group bg-page p-5 text-center hover:bg-secondary">
              <GemSvg crystal={c} className="mx-auto h-24 w-24" />
              <p className="mt-2 font-display text-xl text-foreground group-hover:text-primary">{c.name}</p>
              <p className="font-ui text-[0.7rem] text-muted-foreground">{c.intentions.join(" · ")}</p>
            </Link>
          ))}
        </div>
        <p className="mt-5 text-center"><Link to="/kristali" className="link-ink">Всички 20 камъка →</Link></p>
      </section>

      <section className="frame mt-16 p-10 text-center">
        <p className="label-caps">Тест · 6 въпроса</p>
        <h2 className="mt-3 text-4xl text-foreground md:text-5xl">Кой камък ти пасва днес?</h2>
        <p className="mx-auto mt-3 max-w-md italic text-muted-foreground">Шест кратки въпроса — и един камък, една карта и едно утвърждение за теб.</p>
        <Link to="/test" className="btn-ink mt-6">Започни теста</Link>
      </section>
    </div>
  );
}
