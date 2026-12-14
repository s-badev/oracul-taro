import { useMemo, useSyncExternalStore } from "react";
import type { Chart, PlanetId } from "@/lib/astro";
import {
  POINT_NAMES,
  formatDegree,
  inName,
  ordinalHouse,
  pointOf,
  signNames,
} from "@/lib/astro-view";
import { ShapeSvg } from "./ShapeSvg";
import { wheelShapes } from "./shapes";

const NARROW = "(max-width: 599px)";
const subscribe = (notify: () => void) => {
  const query = window.matchMedia(NARROW);
  query.addEventListener("change", notify);
  return () => query.removeEventListener("change", notify);
};

export function Wheel({
  chart,
  selected,
  onSelect,
}: {
  chart: Chart;
  selected: PlanetId;
  onSelect: (id: PlanetId) => void;
}) {
  const small = useSyncExternalStore(
    subscribe,
    () => window.matchMedia(NARROW).matches,
    () => false,
  );
  const { base, planets } = useMemo(
    () => wheelShapes(chart, { small, selected }),
    [chart, small, selected],
  );

  return (
    <svg
      id="astro-wheel"
      viewBox="-20 -20 680 680"
      role="group"
      aria-label="Натално колело. Същите данни са в таблиците по-долу."
      className="astro-wheel"
    >
      <g aria-hidden="true">
        {base.map((shape, i) => (
          <ShapeSvg key={i} shape={shape} />
        ))}
      </g>
      {planets.map(({ id, x, y, shapes }) => {
        const point = pointOf(chart, id)!;
        const label = [
          `${POINT_NAMES[id]} ${inName(signNames(point))}`,
          formatDegree(point.lon),
          ...(point.house ? [ordinalHouse(point.house)] : []),
          ...(point.retrograde ? ["ретрограден ход"] : []),
        ].join(", ");
        return (
          <g
            key={id}
            className="astro-planet"
            tabIndex={0}
            role="button"
            aria-pressed={id === selected}
            aria-label={label}
            aria-controls="astro-note"
            onClick={() => onSelect(id)}
            onKeyDown={(event) => {
              if (event.key !== "Enter" && event.key !== " ") return;
              event.preventDefault();
              onSelect(id);
            }}
          >
            <circle cx={x} cy={y} r={small ? 26 : 19} className="astro-hit" />
            <circle cx={x} cy={y} r={small ? 21 : 18} className="astro-halo" />
            {shapes.map((shape, i) => (
              <ShapeSvg key={i} shape={shape} />
            ))}
          </g>
        );
      })}
    </svg>
  );
}
