import { PLANET_GLYPHS } from "@/data/astro-glyphs";
import { PLANET_IDS, type AspectType, type Chart, type PointId } from "@/lib/astro";
import { ASPECT_NAMES } from "@/lib/astro-view";
import { ShapeSvg } from "./ShapeSvg";

/** Signs of the aspects around 0,0, drawn as lines. */
const MARKS: Record<AspectType, { d: string; color: string }> = {
  conjunction: { d: "M-2 2a4 4 0 1 0 .01 0M1 3L7-5", color: "var(--muted-foreground)" },
  sextile: { d: "M0-7V7M-6-3.5L6 3.5M-6 3.5L6-3.5", color: "var(--gold)" },
  trine: { d: "M0-7L7 5H-7Z", color: "var(--gold)" },
  square: { d: "M-6-6H6V6H-6Z", color: "var(--foreground)" },
  opposition: {
    d: "M-4 4m-3 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0M4-4m-3 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0M-2 2L2-2",
    color: "var(--foreground)",
  },
};
const LEGEND = ["conjunction", "sextile", "trine", "square", "opposition"] as const;

const Mark = ({ type, transform }: { type: AspectType; transform?: string }) => (
  <path
    d={MARKS[type].d}
    fill="none"
    stroke={MARKS[type].color}
    strokeWidth={1.5}
    transform={transform}
  />
);

/** Every pair of points as a cell, with the sign of its aspect; the points run down the diagonal. */
export function AspectGrid({ chart, cell }: { chart: Chart; cell: number }) {
  const points: PointId[] = chart.timeKnown ? [...PLANET_IDS, "ASC", "MC"] : [...PLANET_IDS];
  const size = points.length * cell;
  const middle = (i: number) => (i + 0.5) * cell;
  const tight = cell < 24;
  return (
    <div className="astro-aspects">
      <svg viewBox={`0 0 ${size} ${size}`} style={{ width: size }}>
        {points.map((id, i) =>
          id === "ASC" || id === "MC" ? (
            <text
              key={id}
              x={middle(i)}
              y={middle(i)}
              dy=".36em"
              textAnchor="middle"
              fill="var(--gold)"
              fontSize={tight ? 8 : 11}
              fontWeight={600}
              style={{ fontFamily: "var(--font-sans)" }}
            >
              {id}
            </text>
          ) : (
            <ShapeSvg
              key={id}
              shape={{
                kind: "glyph",
                glyph: PLANET_GLYPHS[id],
                x: middle(i),
                y: middle(i),
                size: cell * 0.6,
                tone: "bone",
              }}
            />
          ),
        )}
        {points.flatMap((row, y) =>
          points.slice(0, y).map((column, x) => {
            const aspect = chart.aspects.find(
              ({ a, b }) => (a === row && b === column) || (a === column && b === row),
            );
            return (
              <g key={`${row}${column}`} data-pair={`${column} ${row}`}>
                <rect
                  x={x * cell}
                  y={y * cell}
                  width={cell}
                  height={cell}
                  fill="var(--page)"
                  stroke="var(--border)"
                />
                {aspect && (
                  <Mark
                    type={aspect.type}
                    transform={`translate(${middle(x)} ${middle(y)})${tight ? " scale(.75)" : ""}`}
                  />
                )}
              </g>
            );
          }),
        )}
      </svg>
      <div className="astro-aspects-legend astro-u">
        {LEGEND.map((type) => (
          <span key={type}>
            <svg viewBox="-9 -9 18 18">
              <Mark type={type} />
            </svg>
            {ASPECT_NAMES[type]}
          </span>
        ))}
      </div>
    </div>
  );
}
