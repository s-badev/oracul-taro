import { Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { TarotImage } from "@/components/TarotImage";
import { EXAMPLE_POINTS, EXAMPLE_SUMMARY, EXAMPLE_THEMES } from "@/data/astro-example";
import { SIGN_GLYPHS } from "@/data/astro-glyphs";
import { moonTransit, type Chart, type ChartPoint, type PlanetId } from "@/lib/astro";
import {
  isSignPoint,
  linksOf,
  signReading,
  type PickId,
  type SignPointId,
  type Theme,
} from "@/lib/astro-reading";
import {
  ASPECT_NAMES,
  POINT_NAMES,
  SIGN_NAMES,
  cardOfSign,
  formatDegree,
  formatZone,
  inName,
  ordinalHouse,
  pointOf,
  signNames,
  withName,
  writeDate,
  type AppliedChart,
} from "@/lib/astro-view";
import { GlyphIcon } from "./ShapeSvg";

const PENDING = "Прочитът за тази позиция още се пише.";
const UNCERTAIN =
  "Знакът се сменя през този ден. Без час не може да се каже кой от двата прочита е твоят.";

/** The example's own texts count on its houses, so they need the hour. */
const usesOwnTexts = (chart: Chart, example: boolean) => example && chart.timeKnown;

export function Plate({
  title,
  kicker,
  id,
  children,
}: {
  title: string;
  kicker: string;
  id?: string;
  children: ReactNode;
}) {
  return (
    <section className="astro-wrap astro-plate" id={id}>
      <div className="astro-plate-head">
        <h2>{title}</h2>
        <span className="astro-u">{kicker}</span>
      </div>
      {children}
    </section>
  );
}

const localClock = (chart: Chart) =>
  new Date(Date.parse(chart.utc) + chart.offsetSeconds * 1000).toISOString().slice(11, 16);

function appliedText({ input, place, chart }: AppliedChart) {
  const clock = chart.utc.slice(11, 16);
  if (!chart.timeKnown)
    return `Смятано за ${localClock(chart)} местно време (${clock} UTC). Асцендент, домове и несигурни аспекти са скрити.`;
  const utcDate = chart.utc.slice(0, 10);
  const day = utcDate === input.date ? "" : ` на ${writeDate(utcDate)}`;
  const houses = chart.houseSystem.used === "placidus" ? "домове Placidus" : "домове по цели знаци";
  return `${input.time} местно ${inName(place.name)} (${formatZone(chart)}) = ${clock} UTC${day} · тропически зодиак · ${houses}`;
}

interface Headline {
  title: string;
  detail: string | null;
  text: string | null;
  sign: number | null;
}

export function Summary({ applied, example }: { applied: AppliedChart; example: boolean }) {
  const { chart } = applied;
  const textOf = (id: SignPointId) =>
    usesOwnTexts(chart, example) ? EXAMPLE_SUMMARY[id] : signReading(chart, id);
  const items = (["Sun", "Moon"] as const).map((id): Headline => {
    const point = pointOf(chart, id)!;
    return {
      title: `${POINT_NAMES[id]} ${inName(signNames(point))}`,
      detail: point.signChange
        ? `${formatDegree(point.lon)} ${SIGN_NAMES[point.sign]} по обяд · знакът се сменя през деня`
        : formatDegree(point.lon),
      text: textOf(id),
      sign: point.sign,
    };
  });
  items.push(
    chart.asc
      ? {
          title: `Асцендент ${inName(SIGN_NAMES[chart.asc.sign]!)}`,
          detail: formatDegree(chart.asc.lon),
          text: textOf("ASC"),
          sign: chart.asc.sign,
        }
      : {
          title: "Асцендент: неизвестен",
          detail: null,
          text: "Без час на раждане не може да се определи. Не го налучкваме.",
          sign: null,
        },
  );
  const fellBack = chart.warnings.some((warning) => warning.startsWith("placidus"));

  return (
    <Plate
      id="astro-result"
      title="Накратко за теб"
      kicker={example ? "Лист I · пример" : "Лист I"}
    >
      <div className="astro-three">
        {items.map(({ title, detail, text, sign }) => (
          <div className="astro-big" key={title}>
            {sign === null ? <span /> : <GlyphIcon glyph={SIGN_GLYPHS[sign]!} />}
            <div>
              <h3>{title}</h3>
              {detail && <p className="astro-u">{detail}</p>}
              {text && <p>{text}</p>}
            </div>
          </div>
        ))}
      </div>
      <p className="astro-u astro-applied" role="status">
        {appliedText(applied)}
        {fellBack &&
          ". На това място Placidus не може да се изчисли надеждно, затова домовете са по цели знаци."}
      </p>
    </Plate>
  );
}

const placeInChart = (point: ChartPoint) =>
  [
    `${formatDegree(point.lon)} ${SIGN_NAMES[point.sign]}`,
    ...(point.house ? [ordinalHouse(point.house)] : []),
    ...(point.signChange ? ["сменя знака през деня"] : []),
    ...(point.retrograde ? ["ретрограден"] : []),
  ].join(" · ");

function noteText(chart: Chart, example: boolean, id: PickId) {
  if (usesOwnTexts(chart, example)) return EXAMPLE_POINTS[id];
  return isSignPoint(id) ? (signReading(chart, id) ?? UNCERTAIN) : PENDING;
}

export function PointNote({
  chart,
  example,
  selected,
}: {
  chart: Chart;
  example: boolean;
  selected: PickId;
}) {
  const point = pointOf(chart, selected);
  const ascSign = chart.asc && SIGN_NAMES[chart.asc.sign]!;
  const aspects = chart.aspects.filter(({ a, b }) => a === selected || b === selected).slice(0, 4);
  return (
    <aside className="astro-note" id="astro-note" aria-live="polite">
      <p className="astro-u">
        {point ? placeInChart(point) : `${formatDegree(chart.asc!.lon)} ${ascSign}`}
      </p>
      <h3>
        {POINT_NAMES[selected]} {inName(point ? signNames(point) : ascSign!)}
      </h3>
      <p>{noteText(chart, example, selected)}</p>
      <ul>
        {aspects.map(({ a, b, type, orb }) => (
          <li key={`${a}${b}`}>
            <span>
              {ASPECT_NAMES[type]} {withName(POINT_NAMES[a === selected ? b : a])}
            </span>
            <span className="astro-u">{orb.toFixed(1)}°</span>
          </li>
        ))}
        {aspects.length === 0 && (
          <li>{chart.timeKnown ? "Няма главен аспект." : "Няма сигурен аспект без час."}</li>
        )}
      </ul>
    </aside>
  );
}

/** Three written themes for the example; for any other chart its aspects, or nothing at all. */
export function Themes({
  chart,
  example,
  onSelect,
}: {
  chart: Chart;
  example: boolean;
  onSelect: (id: PlanetId) => void;
}) {
  const own = usesOwnTexts(chart, example);
  const themes: Theme[] = own ? EXAMPLE_THEMES : linksOf(chart);
  if (themes.length === 0) return null;
  return (
    <Plate
      title={own ? "Три водещи теми" : "Връзки в картата"}
      kicker={own ? "Лист III · примерен текст" : "Лист III"}
    >
      <div className="astro-themes">
        {themes.map(({ title, from, text, question }) => (
          <article className="astro-theme" key={title}>
            <h3>{title}</h3>
            <div>
              <p>{text}</p>
              {question && <p className="astro-ask">{question}</p>}
              <div className="astro-from">
                {from.map((id) => {
                  const point = pointOf(chart, id)!;
                  return (
                    <button type="button" className="astro-u" key={id} onClick={() => onSelect(id)}>
                      {POINT_NAMES[id]} · {signNames(point)}
                      {point.house && ` · ${ordinalHouse(point.house)}`}
                    </button>
                  );
                })}
              </div>
            </div>
          </article>
        ))}
      </div>
    </Plate>
  );
}

export function Tables({ chart }: { chart: Chart }) {
  const angles = [
    ["Асцендент", chart.asc],
    ["MC", chart.mc],
  ] as const;
  return (
    <Plate title="Позиции и аспекти" kicker="За тези, които четат карти">
      <div className="astro-tables">
        <div className="astro-scroll">
          <table>
            <thead>
              <tr>
                <th className="astro-u">Точка</th>
                <th className="astro-u">Позиция</th>
                {chart.timeKnown && <th className="astro-u">Дом</th>}
              </tr>
            </thead>
            <tbody>
              {chart.points.map((point) => (
                <tr key={point.id}>
                  <td>
                    {POINT_NAMES[point.id]}
                    {point.retrograde && " (R)"}
                  </td>
                  <td>
                    {formatDegree(point.lon)} {SIGN_NAMES[point.sign]}
                    {point.signChange &&
                      ` (${point.signChange.map((sign) => SIGN_NAMES[sign]).join(" → ")})`}
                  </td>
                  {point.house && <td>{point.house}</td>}
                </tr>
              ))}
              {angles.map(
                ([name, angle]) =>
                  angle && (
                    <tr key={name}>
                      <td>{name}</td>
                      <td>
                        {formatDegree(angle.lon)} {SIGN_NAMES[angle.sign]}
                      </td>
                      <td>{angle.house}</td>
                    </tr>
                  ),
              )}
            </tbody>
          </table>
        </div>
        <div className="astro-scroll">
          <table>
            <thead>
              <tr>
                <th className="astro-u">Най-точни аспекти</th>
                <th className="astro-u">Орбис</th>
              </tr>
            </thead>
            <tbody>
              {chart.aspects.slice(0, chart.timeKnown ? 13 : 10).map(({ a, b, type, orb }) => (
                <tr key={`${a}${b}`}>
                  <td>
                    {POINT_NAMES[a]}, {ASPECT_NAMES[type]}, {POINT_NAMES[b]}
                  </td>
                  <td>{orb.toFixed(2)}°</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </Plate>
  );
}

const SOFIA = "Europe/Sofia";
const sofiaDate = () => new Intl.DateTimeFormat("en-CA", { timeZone: SOFIA }).format(new Date());
const longDate = (date: string) =>
  new Intl.DateTimeFormat("bg-BG", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  })
    .format(new Date(`${date}T12:00:00Z`))
    .replace(/\s*г\.?$/, "");

/** Today's date in Sofia; known only in the browser, and renewed after midnight. */
function useSofiaDate() {
  const [date, setDate] = useState<string | null>(null);
  useEffect(() => {
    setDate(sofiaDate());
    const timer = setInterval(() => setDate(sofiaDate()), 30_000);
    return () => clearInterval(timer);
  }, []);
  return date;
}

export function Today({ chart }: { chart: Chart }) {
  const date = useSofiaDate();
  const transit = useMemo(() => date && moonTransit(chart, date, SOFIA), [chart, date]);
  return (
    <Plate title="Днес за твоята карта" kicker={date ? longDate(date) : ""}>
      <div className="astro-today">
        <h3>{transit ? `Луната ${inName(SIGN_NAMES[transit.sign]!)}` : "Луната днес"}</h3>
        {transit && (
          <p>
            {transit.house
              ? `Днес минава през твоя ${ordinalHouse(transit.house)}.`
              : "Без час домът не се определя, затова гледаме само аспектите."}{" "}
            {transit.aspect
              ? `Най-точният ѝ аспект е ${ASPECT_NAMES[transit.aspect.type]} ${withName(POINT_NAMES[transit.aspect.to])} от картата ти (орбис ${transit.aspect.orb.toFixed(1)}° по обяд).`
              : "По обяд няма главен аспект до 4° с картата ти."}
          </p>
        )}
      </div>
    </Plate>
  );
}

const ARCANA_TITLES = [
  "Твоят аркан",
  "Твоите два аркана",
  "Твоите три аркана",
  // Without an hour both the Sun and the Moon can have two possible signs.
  "Твоите четири аркана",
];

export function Arcana({ chart }: { chart: Chart }) {
  const cards = (["Sun", "Moon"] as const).flatMap((id) => {
    const { sign, signChange } = pointOf(chart, id)!;
    return (signChange ?? [sign]).map((value, i) => {
      const part = signChange ? (i === 0 ? ", в началото на деня" : ", в края на деня") : "";
      return {
        key: `${id}${i}`,
        sign: value,
        from: `${POINT_NAMES[id]} ${inName(SIGN_NAMES[value]!)}${part}`,
      };
    });
  });
  if (chart.asc)
    cards.push({
      key: "ASC",
      sign: chart.asc.sign,
      from: `Асцендент ${inName(SIGN_NAMES[chart.asc.sign]!)}`,
    });

  return (
    <Plate title={ARCANA_TITLES[cards.length - 1]!} kicker="Връзка с таро раздела">
      <div className="astro-cards">
        {cards.map(({ key, sign, from }) => {
          const card = cardOfSign(sign);
          return (
            // The card is part of the key, so the previous picture never lingers under a new name.
            <div key={`${key} ${card.slug}`}>
              <Link to="/taro/$slug" params={{ slug: card.slug }} className="astro-card">
                <TarotImage card={card} width={400} />
                <b>{card.name}</b>
              </Link>
              <p className="astro-u">{from}</p>
              {card.slug === "smartta" && (
                <p className="astro-card-note">
                  Означава промяна и край на един етап, не буквална смърт.
                </p>
              )}
            </div>
          );
        })}
      </div>
      <p className="astro-u astro-cap">
        Съответствията са тези, които вече са записани в данните на „Оракул“.
      </p>
    </Plate>
  );
}
