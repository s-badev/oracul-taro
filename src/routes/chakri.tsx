import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { CHAKRAS } from "@/data/misc";
import { crystalBySlug } from "@/data/crystals";
import { tarotBySlug } from "@/data/tarot";
import { PageHead } from "@/components/ornaments";
import { meta } from "@/lib/site";
import { Button } from "@/components/ui/button";
import { CrystalPhoto } from "@/components/CrystalPhoto";
import { RectangleVertical } from "lucide-react";
import figure from "@/data/chakra-figure.json";
import portrait from "@/assets/chakras/chakra-figure-source.png.asset.json";

export const Route = createFileRoute("/chakri")({
  head: () => ({ meta: meta("Чакри — седемте енергийни центъра · Оракул", "Интерактивна карта на седемте чакри: имена, цветове, теми, камъни и карти Таро.") }),
  component: Chakras,
});

function Chakras() {
  const [active, setActive] = useState(3);
  const c = CHAKRAS[active];
  if (!c) return null;
  return (
    <div>
      <PageHead kicker="Седем центъра" title="Чакри" sub="Стара индийска представа за тялото като стълба от светлина. Избери точка." />
      <div className="chakra-layout">
        <figure className="chakra-stage" aria-label="Фигура с чакри">
          <div className="chakra-portrait" style={{ aspectRatio: `${figure.crop.width} / ${figure.crop.height}` }}>
            <div className="chakra-crop"><img src={portrait.url} width={figure.sourceWidth} height={figure.sourceHeight} alt="Мъж в тъмна тениска — фигура със седем чакри" style={{ width: `${figure.render.sourceWidth}%`, left: `${figure.render.offsetX}%`, top: `${figure.render.offsetY}%` }} /></div>
            {CHAKRAS.map((ch, i) => {
              const point = figure.points[ch.id as keyof typeof figure.points];
              return <Button key={ch.id} variant="plain" size="plain" className="chakra-point" data-chakra={ch.id} style={{ left: `${point.x}%`, top: `${point.y}%` }} aria-label={`${ch.name} (${ch.sk})`} aria-pressed={i === active} aria-controls="chakra-details" onClick={() => setActive(i)} onKeyDown={(e) => {
                if (e.key === "ArrowDown") { e.preventDefault(); const next = (i + 1) % CHAKRAS.length; setActive(next); e.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>(".chakra-point")[next]?.focus(); }
                if (e.key === "ArrowUp") { e.preventDefault(); const prev = (i + CHAKRAS.length - 1) % CHAKRAS.length; setActive(prev); e.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>(".chakra-point")[prev]?.focus(); }
              }}><span className="chakra-dot" /><span className="chakra-tooltip" aria-hidden="true">{ch.name}</span></Button>;
            })}
          </div>
        </figure>

        <section className="chakra-info">
          <div key={c.id} id="chakra-details" className="fade-up chakra-content" aria-live="polite">
          <p className="label-caps">{c.sk}</p>
          <h2 className="mt-1 text-5xl text-foreground">{c.name}</h2>
          <dl className="mt-6 grid gap-4 sm:grid-cols-2">
            <div><dt className="label-caps">Цвят</dt><dd className="mt-1 flex items-center gap-2"><span className="chakra-swatch" data-chakra={c.id} />{c.color}</dd></div>
            <div><dt className="label-caps">Тема</dt><dd className="mt-1">{c.theme}</dd></div>
            <div>
              <dt className="label-caps">Камъни</dt>
               <dd className="mt-2 space-y-2">{c.stones.map((s) => { const st = crystalBySlug(s); if (!st) return null; return <Link key={s} to="/kristali/$slug" params={{ slug: s }} className="link-ink flex items-center gap-2"><CrystalPhoto crystal={st} className="h-10 w-10 shrink-0" />{st.name}</Link>; })}</dd>
            </div>
            <div>
              <dt className="label-caps">Карти</dt>
               <dd className="mt-2 space-y-2">{c.cards.map((s) => { const cd = tarotBySlug(s); if (!cd) return null; return <Link key={s} to="/taro/$slug" params={{ slug: s }} className="link-ink flex min-h-10 items-center gap-2"><RectangleVertical className="h-4 w-4 shrink-0" strokeWidth={1.4} />{cd.roman} {cd.name}</Link>; })}</dd>
            </div>
          </dl>
          </div>
          <div className="chakra-picker" role="group" aria-label="Избор на чакра">{CHAKRAS.map((ch, i) => <Button key={ch.id} variant="plain" size="plain" className="chip flex items-center gap-2" data-active={i === active} aria-pressed={i === active} aria-controls="chakra-details" onClick={() => setActive(i)}><span className="chakra-swatch" data-chakra={ch.id} />{ch.name}</Button>)}</div>
        </section>
      </div>
    </div>
  );
}
