import { Link } from "@tanstack/react-router";
import {
  CircleDot,
  FileDown,
  Moon as MoonIcon,
  Orbit,
  RectangleVertical,
  Stars,
} from "lucide-react";
import { TarotImage } from "@/components/TarotImage";
import { Fleuron } from "@/components/ornaments";
import { PLANET_GLYPHS, SIGN_GLYPHS } from "@/data/astro-glyphs";
import type { MoonMonth } from "@/lib/astro";
import { ELEMENT_NAMES, SIGN_NAMES, cardOfSign } from "@/lib/astro-view";
import { MoonSvg } from "./Moon";
import { GlyphIcon } from "./ShapeSvg";
import { round } from "./shapes";

/** The usual days of the signs; the chart works out the real ones. */
const DATES = [
  "21.03 – 19.04",
  "20.04 – 20.05",
  "21.05 – 20.06",
  "21.06 – 22.07",
  "23.07 – 22.08",
  "23.08 – 22.09",
  "23.09 – 22.10",
  "23.10 – 21.11",
  "22.11 – 21.12",
  "22.12 – 19.01",
  "20.01 – 18.02",
  "19.02 – 20.03",
];
const PILLAR_MOON = { phase: 115, lit: 0.71 };
const PHASES: [string, Pick<MoonMonth, "phase" | "lit">][] = [
  ["Новолуние", { phase: 0, lit: 0 }],
  ["Растящ сърп", { phase: 45, lit: 0.15 }],
  ["Първа четвърт", { phase: 90, lit: 0.5 }],
  ["Растяща изпъкнала", { phase: 135, lit: 0.85 }],
  ["Пълнолуние", { phase: 180, lit: 1 }],
  ["Намаляваща изпъкнала", { phase: 225, lit: 0.85 }],
  ["Последна четвърт", { phase: 270, lit: 0.5 }],
  ["Намаляващ сърп", { phase: 315, lit: 0.15 }],
];
const GET = [
  [CircleDot, "Картата на раждането", "Колело с планетите, домовете и аспектите."],
  [
    Stars,
    "Небето над родното ти място",
    "Звездите такива, каквито са били в този миг. Нужен е час.",
  ],
  [MoonIcon, "Луната в твоя ден", "Фазата ѝ и картинка за сваляне."],
  [Orbit, "Планетите около Слънцето", "Къде е била всяка от тях, в мащаб."],
  [RectangleVertical, "Твоите аркани", "Картите Таро, свързани с твоите знаци."],
  [FileDown, "PDF хороскоп", "Всичко събрано в страници за печат."],
] as const;

const Head = ({ title, sub }: { title: string; sub: string }) => (
  <header className="astro-intro-head">
    <Fleuron className="h-4 w-4" />
    <h2>{title}</h2>
    <p>{sub}</p>
  </header>
);

/** A point of the ring, counted from the ascendant; rounded, so server and browser draw the same. */
const onRing = (radius: number, degrees: number) => {
  const angle = (degrees * Math.PI) / 180;
  return { x: round(-radius * Math.cos(angle)), y: round(radius * Math.sin(angle)) };
};

/** The zodiac with the ascendant on its eastern edge. */
function Ring() {
  return (
    <svg viewBox="-100 -100 200 200" aria-hidden="true">
      <circle r="96" fill="none" stroke="var(--border)" />
      <circle r="66" fill="none" stroke="var(--border)" />
      {SIGN_GLYPHS.map((glyph, i) => {
        const { x, y } = onRing(81, i * 30 + 15);
        const inner = onRing(66, i * 30);
        const outer = onRing(96, i * 30);
        return (
          <g key={i}>
            <path d={`M${inner.x} ${inner.y}L${outer.x} ${outer.y}`} stroke="var(--border)" />
            <svg x={x - 9} y={y - 9} width="18" height="18">
              <GlyphIcon glyph={glyph} tone="azure" />
            </svg>
          </g>
        );
      })}
      <path d="M-96 0H-24" stroke="var(--gold)" strokeWidth="2" />
      <path d="M-66 0l12-6v12Z" fill="var(--gold)" />
      <text
        x="10"
        y="4"
        textAnchor="middle"
        fill="var(--gold)"
        style={{ font: "600 13px var(--font-sans)", letterSpacing: ".08em" }}
      >
        ASC
      </text>
    </svg>
  );
}

/** What the page says before there is a chart; it gives way to the first one. */
export function Intro() {
  return (
    <div className="astro-wrap astro-before">
      <Head title="Трите опорни точки" sub="Оттам започва прочитът на всяка карта." />
      <div className="astro-pillars">
        <article>
          <div className="astro-pillar-art astro-pillar-sun">
            <GlyphIcon glyph={PLANET_GLYPHS.Sun} tone="azure" />
          </div>
          <h3>Слънцето</h3>
          <p>
            Какво искаш и как стоиш зад себе си. Това е знакът, който хората наричат „моята зодия“.
          </p>
          <span className="astro-u">Нужна е датата</span>
        </article>
        <article>
          <div className="astro-pillar-art">
            <MoonSvg month={PILLAR_MOON} />
          </div>
          <h3>Луната</h3>
          <p>От какво имаш нужда и какво те успокоява. Сменя знака си на всеки два-три дни.</p>
          <span className="astro-u">Нужна е датата, по-точно с час</span>
        </article>
        <article>
          <div className="astro-pillar-art">
            <Ring />
          </div>
          <h3>Асцендентът</h3>
          <p>
            Първото впечатление, което оставяш. Зодията, изгряваща на изток в мига на раждането.
          </p>
          <span className="astro-u">Нужни са час и място</span>
        </article>
      </div>

      <Head
        title="Дванайсетте знака и техните аркани"
        sub="Всеки знак си има карта в колодата. Докосни я, за да я прочетеш. Граничните дни се разминават с година, а картата ги изчислява точно."
      />
      <div className="astro-signs">
        {SIGN_NAMES.map((name, i) => {
          const card = cardOfSign(i);
          return (
            <Link key={name} to="/taro/$slug" params={{ slug: card.slug }}>
              <TarotImage card={card} width={300} />
              <span className="astro-sign-glyph">
                <GlyphIcon glyph={SIGN_GLYPHS[i]!} tone="azure" />
              </span>
              <b>{name}</b>
              <span className="astro-u">{DATES[i]}</span>
              <span className="astro-u">
                {ELEMENT_NAMES[i % 4]} · {card.name}
              </span>
            </Link>
          );
        })}
      </div>

      <Head
        title="Фазите на Луната"
        sub="Осем фази. Картата ще покаже каква е била Луната на твоята дата."
      />
      <div className="astro-phases">
        {PHASES.map(([name, month]) => (
          <figure key={name}>
            <MoonSvg month={month} />
            <figcaption className="astro-u">{name}</figcaption>
          </figure>
        ))}
      </div>

      <Head title="Какво ще получиш" sub="Попълни формата горе и натисни „Изчисли картата“." />
      <div className="astro-get">
        {GET.map(([Icon, title, text]) => (
          <div key={title}>
            <Icon strokeWidth={1.3} />
            <h3>{title}</h3>
            <p>{text}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
