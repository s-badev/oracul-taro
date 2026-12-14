import { useMemo, useState } from "react";
import { OUTER } from "@/lib/astro";
import { ORBIT_NAMES, inName, pointOf, signNames, type AppliedChart } from "@/lib/astro-view";
import { Shapes } from "./ShapeSvg";
import { hourNote, solarLabel, solarOf, type SolarPlanet } from "./drawings";
import { Plate } from "./sections";
import type { Solar, SolarView } from "./solar-shapes";
import { useNarrow } from "./use-narrow";

const PLANETS: Record<SolarView, readonly SolarPlanet[]> = {
  inner: ["Mercury", "Venus", "Mars"],
  outer: OUTER,
};
const VIEWS = [
  ["inner", "Вътрешни"],
  ["outer", "Външни"],
] as const;

export function SolarSvg({
  solar,
  label,
  onSelect,
}: {
  solar: Solar;
  label: string;
  onSelect?: (id: SolarPlanet) => void;
}) {
  return (
    <svg viewBox="-310 -310 620 620" role="img" aria-label={label} className="astro-solar">
      <Shapes shapes={solar.base} />
      {solar.marks.map(({ id, x, y, shapes }) => {
        const select = id === "Earth" ? undefined : onSelect && (() => onSelect(id));
        return (
          <g key={id} className={select && "astro-mark"} onClick={select}>
            <Shapes shapes={shapes} />
            {select && <circle cx={x} cy={y} r={22} className="astro-hit" />}
          </g>
        );
      })}
    </svg>
  );
}

function sightText({ chart }: AppliedChart, view: SolarView, id: SolarPlanet) {
  const { signChange, retrograde } = pointOf(chart, id)!;
  const name = ORBIT_NAMES[id];
  const signs = signNames(pointOf(chart, id)!);
  const she = id === "Venus";
  const aim =
    view === "inner"
      ? `Линията от Земята през ${name} сочи към ${signs}. ${
          signChange
            ? "Знакът се сменя през този ден."
            : "Затова в картата планетата стои в този знак."
        }`
      : `На този мащаб Земята почти съвпада със Слънцето. ${name} сочи към ${signs}.`;
  const back = she
    ? " Отбелязана е с R: гледана от Земята, тогава се е движела назад."
    : " Отбелязан е с R: гледан от Земята, тогава се е движел назад.";
  return aim + (retrograde ? back : "");
}

export function Planets({ applied }: { applied: AppliedChart }) {
  const small = useNarrow();
  const [view, setView] = useState<SolarView>("inner");
  const [picked, setPicked] = useState<SolarPlanet>("Mercury");
  const solar = useMemo(
    () => solarOf(applied, view, picked, small),
    [applied, view, picked, small],
  );

  return (
    <Plate title="Планетите около Слънцето" kicker="В мащаб, поглед отгоре">
      <div className="astro-split">
        <div>
          <div className="astro-tabs" role="group" aria-label="Мащаб">
            {VIEWS.map(([id, name]) => (
              <button
                key={id}
                type="button"
                aria-pressed={view === id}
                onClick={() => {
                  setView(id);
                  if (!PLANETS[id].includes(picked)) setPicked(PLANETS[id][0]!);
                }}
              >
                {name}
              </button>
            ))}
          </div>
          <SolarSvg solar={solar} label={solarLabel(applied)} onSelect={setPicked} />
        </div>
        <div>
          <div className="astro-box" aria-live="polite">
            <p className="astro-u">Гледано от Земята</p>
            <h3>
              {ORBIT_NAMES[picked]} {inName(signNames(pointOf(applied.chart, picked)!))}
            </h3>
            <p>
              {sightText(applied, view, picked)}
              {hourNote(applied)}
            </p>
          </div>
          <div className="astro-tabs" role="group" aria-label="Планета">
            {PLANETS[view].map((id) => (
              <button
                key={id}
                type="button"
                aria-pressed={id === picked}
                onClick={() => setPicked(id)}
              >
                {ORBIT_NAMES[id]}
              </button>
            ))}
          </div>
          <p className="astro-u astro-remark">
            Плътната линия е погледът от Земята. Прекъснатата е същата посока, пренесена от
            Слънцето, за да се види в кой знак сочи.
          </p>
        </div>
      </div>
    </Plate>
  );
}
