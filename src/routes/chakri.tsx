import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { CHAKRAS } from "@/data/misc";
import { crystalBySlug } from "@/data/crystals";
import { tarotBySlug } from "@/data/tarot";
import { PageHead } from "@/components/ornaments";
import { meta } from "@/lib/site";

export const Route = createFileRoute("/chakri")({
  head: () => ({ meta: meta("Чакри — седемте енергийни центъра · Оракул", "Интерактивна карта на седемте чакри: имена, цветове, теми, камъни и карти Таро.") }),
  component: Chakras,
});

function Chakras() {
  const [active, setActive] = useState(3);
  const c = CHAKRAS[active]!;
  return (
    <div>
      <PageHead kicker="Седем центъра" title="Чакри" sub="Стара индийска представа за тялото като стълба от светлина. Избери точка." />
      <div className="grid items-start gap-10 md:grid-cols-[260px_1fr]">
        <svg viewBox="0 0 200 330" className="mx-auto w-56 text-foreground" role="group" aria-label="Фигура с чакри">
          <g fill="none" stroke="currentColor" strokeWidth="1" opacity="0.7" strokeLinecap="round">
            <circle cx="100" cy="60" r="26" />
            <path d="M88 86 L88 100 M112 86 L112 100" />
            <path d="M88 100 C60 104 50 120 46 150 L38 230 M112 100 C140 104 150 120 154 150 L162 230" />
            <path d="M70 108 C66 160 68 200 72 250 C74 280 70 300 60 322 M130 108 C134 160 132 200 128 250 C126 280 130 300 140 322" />
            <path d="M72 250 C90 262 110 262 128 250" />
            <path d="M100 262 L100 322" opacity="0.5" />
          </g>
          <line x1="100" y1="30" x2="100" y2="290" stroke="var(--color-gold-soft)" strokeWidth="0.6" strokeDasharray="2 3" />
          {CHAKRAS.map((ch, i) => (
            <g
              key={ch.id}
              tabIndex={0}
              role="button"
              aria-label={`${ch.name} (${ch.sk})`}
              aria-pressed={i === active}
              onClick={() => setActive(i)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setActive(i); }
                if (e.key === "ArrowDown") { e.preventDefault(); setActive(Math.min(6, i + 1)); }
                if (e.key === "ArrowUp") { e.preventDefault(); setActive(Math.max(0, i - 1)); }
              }}
              className="cursor-pointer outline-none [&:focus-visible>circle:first-child]:stroke-[var(--color-gold)]"
            >
              <circle cx="100" cy={ch.y} r={i === active ? 13 : 10} fill="var(--color-page)" stroke="var(--color-foreground)" strokeWidth={i === active ? 1.5 : 0.8} />
              <circle cx="100" cy={ch.y} r={i === active ? 8 : 6} fill={ch.hex} />
            </g>
          ))}
        </svg>

        <section key={c.id} className="fade-up frame p-6 md:p-8" aria-live="polite">
          <p className="label-caps">{c.sk}</p>
          <h2 className="mt-1 text-5xl text-foreground">{c.name}</h2>
          <dl className="mt-6 grid gap-4 sm:grid-cols-2">
            <div><dt className="label-caps">Цвят</dt><dd className="mt-1 flex items-center gap-2"><span className="inline-block h-3 w-3 rounded-full border border-border" style={{ background: c.hex }} />{c.color}</dd></div>
            <div><dt className="label-caps">Тема</dt><dd className="mt-1">{c.theme}</dd></div>
            <div>
              <dt className="label-caps">Камъни</dt>
              <dd className="mt-1">{c.stones.map((s, i) => { const st = crystalBySlug(s)!; return <span key={s}>{i > 0 && ", "}<Link to="/kristali/$slug" params={{ slug: s }} className="link-ink">{st.name}</Link></span>; })}</dd>
            </div>
            <div>
              <dt className="label-caps">Карти</dt>
              <dd className="mt-1">{c.cards.map((s, i) => { const cd = tarotBySlug(s)!; return <span key={s}>{i > 0 && ", "}<Link to="/taro/$slug" params={{ slug: s }} className="link-ink">{cd.roman} {cd.name}</Link></span>; })}</dd>
            </div>
          </dl>
          <p className="font-ui mt-6 text-xs text-muted-foreground">Използвай стрелките ↑ ↓ за движение между чакрите.</p>
        </section>
      </div>
    </div>
  );
}
