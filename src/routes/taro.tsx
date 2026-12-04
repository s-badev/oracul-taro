import { Button } from "@/components/ui/button";
import { createFileRoute, Link, Outlet, useMatches } from "@tanstack/react-router";
import { useState } from "react";
import { ELEMENTS, TAROT, type Element } from "@/data/tarot";
import { TarotImage } from "@/components/TarotImage";
import { PageHead } from "@/components/ornaments";
import { meta } from "@/lib/site";

export const Route = createFileRoute("/taro")({
  head: () => ({ meta: meta("Таро — Старшите аркани · Оракул", "22-те Старши аркана от колодата Райдър–Уейт–Смит с топли, психологически тълкувания.") }),
  component: TarotLayout,
});

function TarotLayout() {
  const matches = useMatches();
  const isChild = matches.some((m) => m.routeId === "/taro/$slug");
  return isChild ? <Outlet /> : <TarotGallery />;
}

function TarotGallery() {
  const [el, setEl] = useState<Element | null>(null);
  const [q, setQ] = useState("");
  const list = TAROT.filter((c) => (!el || c.element === el) && (c.name + c.keywords.join(" ")).toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <div>
      <PageHead kicker="Старши аркани · XXII" title="Таро" sub="Двадесет и две карти — двадесет и две глави от пътя на човека." />
      <div className="mb-8 flex flex-col items-center gap-4 md:flex-row md:justify-between">
        <div className="flex flex-wrap justify-center gap-2">
          <Button variant="plain" size="plain" className="chip" data-active={el === null} aria-pressed={el === null} onClick={() => setEl(null)}>Всички</Button>
          {ELEMENTS.map((e) => (
            <Button variant="plain" size="plain" key={e} className="chip" data-active={el === e} aria-pressed={el === e} onClick={() => setEl(e)}>{e}</Button>
          ))}
        </div>
        <input className="field max-w-xs" placeholder="Търси карта или ключова дума…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Търсене" />
      </div>
      <p role="status" className="mb-4 text-sm text-muted-foreground">{list.length} от 22 карти</p>
      <div className="grid grid-cols-1 gap-4 min-[400px]:grid-cols-2 sm:grid-cols-3 lg:grid-cols-4">
        {list.map((c) => (
          <Link key={c.slug} to="/taro/$slug" params={{ slug: c.slug }} className="catalog-item group text-center">
            <div className="tarot-art"><TarotImage card={c} width={300} className="transition-transform group-hover:-translate-y-1" /></div>
            <div className="catalog-info">
            <p className="font-display mt-3 text-sm text-primary">{c.roman}</p>
            <p className="font-display text-xl text-foreground">{c.name}</p>
            <p className="font-ui text-[0.68rem] text-muted-foreground">{c.element}</p></div>
          </Link>
        ))}
      </div>
      {list.length === 0 && <p className="text-center italic text-muted-foreground">Няма карта с такова име.</p>}
    </div>
  );
}
