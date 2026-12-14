import { useMemo, useState } from "react";
import type { BodyId } from "@/lib/astro";
import type { useStars } from "@/lib/astro-stars";
import {
  POINT_NAMES,
  daylightText,
  heightText,
  skyRows,
  type AppliedChart,
} from "@/lib/astro-view";
import { Shapes } from "./ShapeSvg";
import { domeLabel, domeOf } from "./drawings";
import { Plate } from "./sections";
import type { Dome } from "./sky-shapes";
import { useNarrow } from "./use-narrow";

/** The sky as a picture. The same bodies can be picked in the table, with the keyboard too. */
export function DomeSvg({
  dome,
  label,
  selected,
  onSelect,
}: {
  dome: Dome;
  label: string;
  selected?: BodyId;
  onSelect?: (id: BodyId) => void;
}) {
  return (
    <svg viewBox="-400 -400 800 800" role="img" aria-label={label} className="astro-dome">
      <Shapes shapes={dome.under} />
      {dome.marks.map(({ id, x, y, shapes }) => (
        <g key={id} className={onSelect && "astro-mark"} onClick={onSelect && (() => onSelect(id))}>
          <Shapes shapes={shapes} />
          {onSelect && <circle cx={x} cy={y} r={dome.mark + 7} className="astro-hit" />}
          {id === selected && <circle cx={x} cy={y} r={dome.mark} className="astro-picked" />}
        </g>
      ))}
      <Shapes shapes={dome.over} />
    </svg>
  );
}

export function Sky({ applied, sky }: { applied: AppliedChart; sky: ReturnType<typeof useStars> }) {
  const [selected, setSelected] = useState<BodyId>("Mercury");
  const { stars, failed, retry } = sky;
  const { chart, input, place } = applied;
  const small = useNarrow();
  const rows = useMemo(() => skyRows(applied), [applied]);
  const dome = useMemo(
    () => (chart.timeKnown ? domeOf(applied, rows, stars, small) : null),
    [applied, chart, rows, stars, small],
  );
  const picked = rows.find(({ id }) => id === selected)!;
  const sun = rows.find(({ id }) => id === "Sun")!;

  return (
    <Plate
      title={`Небето над ${place.name}`}
      kicker={dome ? "Звезди до пета величина" : "Знаци и съзвездия"}
    >
      <div className="astro-split">
        <div>
          {dome ? (
            <>
              <DomeSvg
                dome={dome}
                label={domeLabel(applied)}
                selected={selected}
                onSelect={setSelected}
              />
              <p className="astro-u astro-caption">
                С горе, изток вляво: така се вижда, когато гледаш нагоре
              </p>
              {failed && (
                <div role="alert" className="astro-error">
                  <p>Звездите не се заредиха. Планетите са на местата си.</p>
                  <div className="astro-actions">
                    <button type="button" className="astro-button-line" onClick={retry}>
                      Опитай пак
                    </button>
                  </div>
                </div>
              )}
            </>
          ) : (
            <p className="astro-no-sky">Небето зависи от часа. Без него не се рисува.</p>
          )}
        </div>
        <div>
          {picked.seen && (
            <div className="astro-box" aria-live="polite">
              <p className="astro-u">{input.time} местно време</p>
              <h3>
                {POINT_NAMES[picked.id]}: знак {picked.signs}, съзвездие {picked.constellations}
              </h3>
              <p>
                {heightText(picked.seen)} {daylightText(sun.seen!.alt)}
              </p>
            </div>
          )}
          <div className="astro-scroll">
            <table className="astro-table">
              <thead>
                <tr>
                  <th className="astro-u">Точка</th>
                  <th className="astro-u">Знак</th>
                  <th className="astro-u">Съзвездие</th>
                  {dome && <th className="astro-u">Небе</th>}
                </tr>
              </thead>
              <tbody>
                {rows.map(({ id, signs, constellations, seen }) =>
                  seen ? (
                    <tr
                      key={id}
                      className={id === selected ? "astro-row astro-row-on" : "astro-row"}
                      onClick={() => setSelected(id)}
                    >
                      <td>
                        <button type="button" aria-pressed={id === selected}>
                          {POINT_NAMES[id]}
                        </button>
                      </td>
                      <td>{signs}</td>
                      <td>{constellations}</td>
                      <td>{seen.alt > 0 ? "над" : "под"}</td>
                    </tr>
                  ) : (
                    <tr key={id}>
                      <td>{POINT_NAMES[id]}</td>
                      <td>{signs}</td>
                      <td>{constellations}</td>
                    </tr>
                  ),
                )}
              </tbody>
            </table>
          </div>
          <p className="astro-u astro-remark">
            Знак и съзвездие не са едно и също. Знаците са 12 равни части от пътя на Слънцето.
            Съзвездията са с различна големина и са се изместили спрямо тях.
          </p>
        </div>
      </div>
    </Plate>
  );
}
