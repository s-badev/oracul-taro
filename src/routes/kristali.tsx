import { Button } from "@/components/ui/button";
import { createFileRoute, Link, Outlet, useMatches } from "@tanstack/react-router";
import { useState } from "react";
import { CHAKRA_NAMES, CRYSTALS, INTENTIONS, type Intention } from "@/data/crystals";
import { CrystalPhoto } from "@/components/CrystalPhoto";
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
  const [q, setQ] = useState("");
  const [it, setIt] = useState<Intention | null>(null);
  const list = CRYSTALS.filter((c) => (!ch || c.chakras.includes(ch)) && (!it || c.intentions.includes(it)) && (c.name + " " + c.intentions.join(" ")).toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <div>
      <PageHead kicker="Лапидарий" title="Кристали" sub="Камъкът не върши работата вместо теб — той е котва за намерението ти." />
      <input className="field mb-5 max-w-md" placeholder="Търси кристал или намерение…" aria-label="Търсене на кристали" value={q} onChange={e => setQ(e.target.value)} />
      <div className="mb-3 flex flex-wrap items-center justify-center gap-2">
        <span className="label-caps mr-2">Чакра</span>
        <Button variant="plain" size="plain" className="chip" data-active={!ch} aria-pressed={!ch} onClick={() => setCh(null)}>Всички</Button>
        {CHAKRA_NAMES.map((c) => <Button variant="plain" size="plain" key={c} className="chip" data-active={ch === c} aria-pressed={ch === c} onClick={() => setCh(c)}>{c}</Button>)}
      </div>
      <div className="mb-10 flex flex-wrap items-center justify-center gap-2">
        <span className="label-caps mr-2">Намерение</span>
        <Button variant="plain" size="plain" className="chip" data-active={!it} aria-pressed={!it} onClick={() => setIt(null)}>Всички</Button>
        {INTENTIONS.map((c) => <Button variant="plain" size="plain" key={c} className="chip" data-active={it === c} aria-pressed={it === c} onClick={() => setIt(c)}>{c}</Button>)}
      </div>
      <p role="status" className="mb-4 text-sm text-muted-foreground">{list.length} от 20 кристала</p>
      <div className="grid grid-cols-1 gap-4 min-[400px]:grid-cols-2 sm:grid-cols-3 lg:grid-cols-4">
        {list.map((c) => (
          <Link key={c.slug} to="/kristali/$slug" params={{ slug: c.slug }} className="catalog-item group p-4 text-center hover:bg-secondary">
            <CrystalPhoto crystal={c} className="mx-auto h-32 w-32" />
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
