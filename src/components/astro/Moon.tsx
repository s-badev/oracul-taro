import { useMemo } from "react";
import type { MoonMonth } from "@/lib/astro";
import {
  POINT_NAMES,
  inName,
  moonText,
  phaseName,
  pointOf,
  signNames,
  type AppliedChart,
} from "@/lib/astro-view";
import { Shapes } from "./ShapeSvg";
import { SharePicture } from "./ShareCard";
import { hourNote, monthLineOf, monthOf } from "./drawings";
import { moonDisc, moonShareShapes } from "./moon-shapes";
import { Plate } from "./sections";
import { useNarrow } from "./use-narrow";

export function MoonSvg({
  month,
  className,
}: {
  month: Pick<MoonMonth, "phase" | "lit">;
  className?: string;
}) {
  const shapes = useMemo(() => moonDisc(0, 0, 150, month.phase, { detail: true }), [month]);
  return (
    <svg
      viewBox="-160 -160 320 320"
      role="img"
      aria-label={`${phaseName(month)}, осветена на ${Math.round(month.lit * 100)} на сто`}
      className={className}
    >
      <Shapes shapes={shapes} />
    </svg>
  );
}

export function Moon({ applied }: { applied: AppliedChart }) {
  const { chart } = applied;
  const small = useNarrow();
  const month = useMemo(() => monthOf(applied), [applied]);
  const line = useMemo(() => monthLineOf(applied, small), [applied, small]);
  const share = useMemo(() => moonShareShapes(month), [month]);

  return (
    <Plate title="Луната в твоя ден" kicker="Фаза и лунен месец">
      <div className="astro-split astro-split-middle">
        <MoonSvg month={month} className="astro-moon" />
        <div className="astro-phase">
          <p className="astro-u">
            {POINT_NAMES.Moon} {inName(signNames(pointOf(chart, "Moon")!))}
          </p>
          <h3>{phaseName(month)}</h3>
          <p>
            {moonText(month)}
            {hourNote(applied)}
          </p>
          <svg
            viewBox="0 0 520 96"
            role="img"
            aria-label="Лунният месец около датата на раждане"
            className="astro-month"
          >
            <Shapes shapes={line} />
          </svg>
        </div>
      </div>
      <div className="astro-moon-share">
        <SharePicture
          shapes={share}
          fileName="oracul-luna.png"
          label={`Картинка за споделяне с лунната фаза: ${phaseName(month)}`}
          save="Изтегли луната"
        >
          Втора картинка за споделяне: само фазата. Без дата, час и място на раждане.
        </SharePicture>
      </div>
    </Plate>
  );
}
