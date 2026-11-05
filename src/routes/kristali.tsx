import { createFileRoute, Link, Outlet, useMatches } from "@tanstack/react-router";
import { useState } from "react";
import { CHAKRA_NAMES, CRYSTALS, INTENTIONS, type Intention } from "@/data/crystals";
import { GemSvg } from "@/components/GemSvg";
import { PageHead } from "@/components/ornaments";
import { meta } from "@/lib/site";

export const Route = createFileRoute("/kristali")({
  head: () => ({ meta: meta("Кристали — 20 камъка за практика · Оракул", "Аметист, розов кварц, цитрин, селенит и още: значения, чакри, почистване и предупреждения за вода.") }),
  component: Layout,
});

function Layout() {
  const isChild = useMatches().some((m) => m.routeId === "/kristali/$slug");
  return isChild ? <Outlet /> : <Gallery />;
}

function Gallery() {
  const [ch, setCh] = useState<string | null>(null);
  const [it, setIt] = useState<Intention | null>(null);
  const list = CRYSTALS.filter((c) => (!ch || c.chakras.includes(ch)) && (!it || c.intentions.includes(it)));
  return (
    <div>
      <PageHead kicker="Лапидарий" title="Кристали" sub="Камъкът не върши работата вместо теб — той е котва за намерението ти." />
      <div className="mb-3 flex flex-wrap items-center justify-center gap-2">
        <span className="label-caps mr-2">Чакра</span>
        <button className="chip" data-active={!ch} onClick={() => setCh(null)}>Всички</button>
        {CHAKRA_NAMES.map((c) => <button key={c} className="chip" data-active={ch === c} onClick={() => setCh(c)}>{c}</button>)}
      </div>
      <div className="mb-10 flex flex-wrap items-center justify-center gap-2">
        <span className="label-caps mr-2">Намерение</span>
        <button className="chip" data-active={!it} onClick={() => setIt(null)}>Всички</button>
        {INTENTIONS.map((c) => <button key={c} className="chip" data-active={it === c} onClick={() => setIt(c)}>{c}</button>)}
      </div>
      <div className="grid grid-cols-2 gap-px border border-border bg-border sm:grid-cols-3 lg:grid-cols-4">
        {list.map((c) => (
          <Link key={c.slug} to="/kristali/$slug" params={{ slug: c.slug }} className="group bg-page p-5 text-center hover:bg-secondary">
            <GemSvg crystal={c} className="mx-auto h-24 w-24" />
            <p className="font-display mt-2 text-xl text-foreground group-hover:text-primary">{c.name}</p>
            <p className="font-ui text-[0.68rem] text-muted-foreground">{c.chakras.join(" · ")}</p>
            {!c.waterSafe && <p className="font-ui mt-1 text-[0.65rem] text-primary">Без вода</p>}
          </Link>
        ))}
      </div>
      {list.length === 0 && <p className="mt-6 text-center italic text-muted-foreground">Няма камък с тази комбинация.</p>}
      <p className="mt-10 text-center"><Link to="/zarezhdane" className="btn-line">Как да заредиш камък →</Link></p>
    </div>
  );
}
