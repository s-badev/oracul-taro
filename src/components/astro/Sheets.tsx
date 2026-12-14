import { Fragment, memo, type ReactNode } from "react";
import { SIGN_GLYPHS } from "@/data/astro-glyphs";
import { balanceOf } from "@/lib/astro";
import {
  DEATH_NOTE,
  arcanaOf,
  pointReading,
  themesOf,
  usesOwnTexts,
  type PickId,
} from "@/lib/astro-reading";
import type { StarMap } from "@/lib/astro-stars";
import {
  POINT_NAMES,
  SIGN_NAMES,
  daylightText,
  formatDegree,
  inName,
  longDate,
  moonText,
  phaseName,
  pointOf,
  signNames,
  skyRows,
  writeDate,
  type AppliedChart,
} from "@/lib/astro-view";
import { ElementsGrid } from "./Elements";
import { MoonSvg } from "./Moon";
import { SolarSvg } from "./Planets";
import { GlyphIcon, Shapes } from "./ShapeSvg";
import { DomeSvg } from "./Sky";
import {
  balanceText,
  domeLabel,
  domeOf,
  hourNote,
  monthOf,
  skippedText,
  solarLabel,
  solarOf,
} from "./drawings";
import { AspectsTable, PositionsTable } from "./sections";
import { NUMERALS, wheelShapes } from "./shapes";

/** One A4 page of the atlas. */
interface Sheet {
  name: string;
  content: ReactNode;
  /** Pages meant for reading use larger letters. */
  reading?: boolean;
}

const ORDER: PickId[] = [
  "Sun",
  "Moon",
  "ASC",
  "Mercury",
  "Venus",
  "Mars",
  "Jupiter",
  "Saturn",
  "Uranus",
  "Neptune",
  "Pluto",
  "Node",
];
const ARCANA_TITLES = ["Арканът", "Двата аркана", "Трите аркана", "Четирите аркана"];

const placeOf = ({ chart }: AppliedChart, id: PickId) => {
  const point = pointOf(chart, id);
  const { lon, sign } = point ?? chart.asc!;
  const signs = point?.signChange ?? [sign];
  return {
    signs,
    name: point ? signNames(point) : SIGN_NAMES[sign]!,
    // Without an hour the degree belongs to noon, and so does one of two possible signs.
    degree: [
      formatDegree(lon),
      ...(signs.length > 1 ? [SIGN_NAMES[sign]] : []),
      ...(chart.timeKnown ? [] : ["по обяд"]),
    ].join(" "),
    house: point?.house ?? null,
  };
};

function Cover({ applied }: { applied: AppliedChart }) {
  const { chart, input, place } = applied;
  const { base, planets, asc } = wheelShapes(chart, {});
  const big = (["Sun", "Moon", "ASC"] as const).filter((id) => id !== "ASC" || chart.asc);
  const when = [longDate(input.date), input.time ?? "без час", place.name].join(" · ");
  return (
    <div className="astro-cover">
      <p className="astro-u">ОРАКУЛ</p>
      <h1>Небето при раждането</h1>
      <p className="astro-u">{when.toUpperCase()}</p>
      <svg viewBox="-20 -20 680 680" className="astro-cover-wheel">
        <Shapes
          shapes={[...base, ...[...planets, ...(asc ? [asc] : [])].flatMap((m) => m.shapes)]}
        />
      </svg>
      <div
        className="astro-cover-signs"
        style={{ gridTemplateColumns: `repeat(${big.length}, 1fr)` }}
      >
        {big.map((id) => {
          const { signs, name, degree } = placeOf(applied, id);
          return (
            <div key={id}>
              <div>
                {signs.map((sign) => (
                  <GlyphIcon key={sign} glyph={SIGN_GLYPHS[sign]!} tone="azure" />
                ))}
              </div>
              <p className="astro-u">{POINT_NAMES[id].toUpperCase()}</p>
              <h3>{name}</h3>
              <p className="astro-u">{degree}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Themes({ applied, example }: { applied: AppliedChart; example: boolean }) {
  const { chart } = applied;
  const themes = themesOf(chart, example);
  const arcana = arcanaOf(chart);
  return (
    <>
      {themes.length > 0 && (
        <div className="astro-sheet-part">
          <h2>{usesOwnTexts(chart, example) ? "Три водещи теми" : "Връзки в картата"}</h2>
          {themes.map(({ title, text, question }) => (
            <div className="astro-sheet-theme" key={title}>
              <h3>{title}</h3>
              <p>{text}</p>
              {question && <p className="astro-ask">{question}</p>}
            </div>
          ))}
        </div>
      )}
      <h2>{ARCANA_TITLES[arcana.length - 1]}</h2>
      <div
        className="astro-sheet-arcana"
        style={{ gridTemplateColumns: `repeat(${arcana.length === 4 ? 2 : 3}, 1fr)` }}
      >
        {arcana.map(({ card, from }) => (
          <div key={card.slug}>
            {from.map((point, i) => (
              <p className="astro-u" key={point}>
                {i === 0 && `${card.roman} · `}
                {point.toUpperCase()}
              </p>
            ))}
            <h3>{card.name}</h3>
            <p>{card.slug === "smartta" ? DEATH_NOTE : card.keywords.join("\u00a0· ")}</p>
          </div>
        ))}
      </div>
    </>
  );
}

function Points({ applied, example }: { applied: AppliedChart; example: boolean }) {
  const { chart } = applied;
  return (
    <>
      <h2>Позиция по позиция</h2>
      <div className="astro-sheet-points">
        {ORDER.map((id) => {
          const text = pointReading(chart, example, id);
          if (!text) return null;
          const { name, degree, house } = placeOf(applied, id);
          return (
            <div key={id}>
              <h3>
                {POINT_NAMES[id]} {inName(name)}
              </h3>
              <p className="astro-u">
                {degree}
                {house && ` · ${NUMERALS[house - 1]} дом`}
              </p>
              <p>{text}</p>
            </div>
          );
        })}
      </div>
    </>
  );
}

function SkySheet({ applied, stars }: { applied: AppliedChart; stars: StarMap | null }) {
  const rows = skyRows(applied);
  const sun = rows.find(({ id }) => id === "Sun")!;
  const light = daylightText(sun.seen!.alt)
    .replace(/,? но са били там/, "")
    .replace(/\.$/, "");
  return (
    <>
      <h2>Небето над {applied.place.name}</h2>
      <div className="astro-sheet-dome">
        <DomeSvg dome={domeOf(applied, rows, stars)} label={domeLabel(applied)} />
      </div>
      <p className="astro-u astro-sheet-caption">
        {`С горе, изток вляво · ${light}`.toUpperCase()}
      </p>
      <table>
        <thead>
          <tr>
            <th>Точка</th>
            <th>Знак</th>
            <th>Съзвездие</th>
            <th>Небе</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ id, signs, constellations, seen }) => (
            <tr key={id}>
              <td>{POINT_NAMES[id]}</td>
              <td>{signs}</td>
              <td>{constellations}</td>
              <td>{seen!.alt > 0 ? "над хоризонта" : "под хоризонта"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

function MoonAndPlanets({ applied }: { applied: AppliedChart }) {
  const month = monthOf(applied);
  return (
    <>
      <h2>Луната в твоя ден</h2>
      <div className="astro-sheet-moon">
        <MoonSvg month={month} />
        <div>
          <h3>{phaseName(month.phase)}</h3>
          <p>
            {moonText(month)}
            {hourNote(applied)}
          </p>
        </div>
      </div>
      <h2>Планетите около Слънцето</h2>
      <div className="astro-sheet-solar">
        <SolarSvg solar={solarOf(applied, "inner", null)} label={solarLabel(applied)} />
      </div>
      <p className="astro-u astro-sheet-caption">ВЪТРЕШНИТЕ ПЛАНЕТИ В МАЩАБ, ПОГЛЕД ОТГОРЕ</p>
    </>
  );
}

function ElementsAndTables({ applied }: { applied: AppliedChart }) {
  const { chart } = applied;
  const balance = balanceOf(chart);
  return (
    <>
      <h2>Стихии и качества</h2>
      <ElementsGrid balance={balance} />
      <p className="astro-sheet-sum">
        {balanceText(balance)} {skippedText(chart, balance)}
        {hourNote(applied)}
      </p>
      <div className="astro-sheet-tables">
        <PositionsTable chart={chart} />
        <AspectsTable chart={chart} />
      </div>
      <p className="astro-u">АСТРОЛОГИЯТА Е ПОВОД ЗА САМОНАБЛЮДЕНИЕ, НЕ ПРОГНОЗА.</p>
    </>
  );
}

/**
 * The pages of the atlas, one after another; `wrap` can frame each of them. Without an hour there
 * is no sky to draw, so its page is left out.
 */
export const Sheets = memo(function Sheets({
  applied,
  example,
  stars,
  wrap = (page) => page,
}: {
  applied: AppliedChart;
  example: boolean;
  stars: StarMap | null;
  wrap?: (page: ReactNode, name: string, number: number) => ReactNode;
}) {
  const { chart, input, place } = applied;
  const themes = themesOf(chart, example).length > 0;
  const sheets: Sheet[] = [
    { name: "Корица", content: <Cover applied={applied} /> },
    {
      name: themes ? "Теми и аркани" : "Аркани",
      content: <Themes applied={applied} example={example} />,
      reading: true,
    },
    {
      name: "Позиция по позиция",
      content: <Points applied={applied} example={example} />,
      reading: true,
    },
    ...(chart.timeKnown
      ? [{ name: "Небето", content: <SkySheet applied={applied} stars={stars} /> }]
      : []),
    { name: "Луната и планетите", content: <MoonAndPlanets applied={applied} /> },
    { name: "Стихии и таблици", content: <ElementsAndTables applied={applied} /> },
  ];
  const birth = [writeDate(input.date), input.time ?? "без час", place.name].join(", ");
  return sheets.map(({ name, content, reading }, i) => (
    <Fragment key={name}>
      {wrap(
        <div className={reading ? "astro-sheet astro-sheet-reading" : "astro-sheet"}>
          {content}
          <div className="astro-sheet-foot">
            <span>ОРАКУЛ · {birth.toUpperCase()}</span>
            <span>
              {i + 1} / {sheets.length}
            </span>
          </div>
        </div>,
        name,
        i + 1,
      )}
    </Fragment>
  ));
});
