import { Bookmark, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { crystalBySlug } from "@/data/crystals";
import { TAROT } from "@/data/tarot";
import { CrystalPhoto, CrystalCredit } from "@/components/CrystalPhoto";
import { useJournal } from "@/lib/journal";
import { meta } from "@/lib/site";

export const Route = createFileRoute("/kristali/$slug")({
  loader: ({ params }) => {
    const stone = crystalBySlug(params.slug);
    if (!stone) throw notFound();
    return { stone };
  },
  head: ({ loaderData }) => ({
    meta: loaderData
      ? meta(`${loaderData.stone.name} — Кристали · Оракул`, loaderData.stone.description)
      : [{ title: "Камъкът не е намерен · Оракул" }, { name: "robots", content: "noindex" }],
  }),
  notFoundComponent: () => <p className="text-center italic">Този камък не е в лапидария. <Link to="/kristali" className="link-ink">Към Кристали</Link></p>,
  component: StonePage,
});

function StonePage() {
  const { stone } = Route.useLoaderData();
  const { state, toggle } = useJournal();
  const saved = state.stones.includes(stone.slug);
  const cards = TAROT.filter((c) => c.crystal === stone.slug);
  return (
    <article className="fade-up">
      <Link to="/kristali" className="link-ink">← Всички камъни</Link>
      <div className="mt-6 grid gap-10 md:grid-cols-[360px_minmax(0,1fr)]">
        <div className="frame p-4"><CrystalPhoto crystal={stone} eager className="w-full" /><CrystalCredit crystal={stone} /></div>
        <div>
          <p className="label-caps">{stone.intentions.join(" · ")}</p>
          <h1 className="mt-2 text-5xl text-foreground md:text-6xl">{stone.name}</h1>
          <p className="drop-cap mt-5 text-lg leading-relaxed">{stone.description}</p>
          <h2 className="mt-6 text-2xl">Традиционни асоциации</h2>
          <dl className="font-ui mt-3 grid grid-cols-2 gap-4 border-b border-border pb-4 text-sm">
            <div><dt className="text-xs text-muted-foreground">Чакри</dt><dd>{stone.chakras.join(", ")}</dd></div>
            <div><dt className="text-xs text-muted-foreground">Зодия</dt><dd>{stone.zodiac}</dd></div>
            <div><dt className="text-xs text-muted-foreground">Намерения</dt><dd>{stone.intentions.join(", ")}</dd></div>
          </dl>
          <h2 className="mt-5 text-2xl">Физически свойства и грижа</h2>
          <dl className="mt-3 flex flex-wrap gap-5 text-sm"><div><dt className="text-muted-foreground">Твърдост (Моос)</dt><dd>{stone.hardness}</dd></div><div><dt className="text-muted-foreground">Контакт с вода</dt><dd>{stone.waterSafe ? "Кратко изплакване" : "Без вода и влага"}</dd></div></dl>
          {!stone.waterSafe && (
            <div role="alert" className="mt-6 border-2 border-primary p-4">
              <p className="font-ui text-sm font-medium uppercase tracking-[0.14em] text-primary">⚠ Не потапяй във вода</p>
              <p className="mt-1 text-sm">{stone.name} се поврежда от вода и влага. Използвай само сухи методи за почистване.</p>
            </div>
          )}
        </div>
      </div>
      <div className="mt-10 grid gap-8 md:grid-cols-2">
        <section>
          <h2 className="text-3xl text-foreground">Почистване и зареждане</h2>
          <p className="mt-2 leading-relaxed">{stone.cleanse}</p>
          <Link to="/zarezhdane" className="link-ink mt-3 inline-block">Ритуал в шест стъпки →</Link>
        </section>
        <section>
          <h2 className="text-3xl text-foreground">Какво да избягваш</h2>
          <p className="mt-2 leading-relaxed text-muted-foreground">{stone.avoid}</p>
        </section>
      </div>
      <blockquote className="my-12 text-center">
        <p className="label-caps">Утвърждение</p>
        <p className="font-display mt-3 text-4xl italic text-foreground">„{stone.affirmation}“</p>
      </blockquote>
      {cards.length > 0 && (
        <p className="text-center text-sm text-muted-foreground">
          Свързани карти:{" "}
          {cards.map((c, i) => (
            <span key={c.slug}>{i > 0 && ", "}<Link to="/taro/$slug" params={{ slug: c.slug }} className="link-ink">{c.roman} {c.name}</Link></span>
          ))}
        </p>
      )}
      <p className="mt-6 text-center"><Button variant="plain" size="plain" onClick={() => toggle("stones", stone.slug)} className="btn-line" aria-pressed={saved}>{saved ? <Check /> : <Bookmark />}{saved ? "В любими" : "Добави в любими"}</Button></p>
    </article>
  );
}
