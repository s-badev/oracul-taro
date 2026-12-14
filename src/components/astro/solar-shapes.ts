import { PLANET_GLYPHS, SIGN_GLYPHS } from "@/data/astro-glyphs";
import type { Orbit, OrbitId } from "@/lib/astro";
import { ORBIT_NAMES } from "@/lib/astro-view";
import { leader } from "./sky-shapes";
import { nudge, round, type PointMark, type Shape } from "./shapes";

export type SolarView = "inner" | "outer";

/** Drawing units in one astronomical unit. */
const SCALE: Record<SolarView, number> = { inner: 140, outer: 5.1 };
/** The signs stand between these two circles. */
const [RING, EDGE] = [260, 290];

const onRing = (lon: number, r: number) => {
  const angle = (lon * Math.PI) / 180;
  return { x: round(r * Math.cos(angle)), y: round(-r * Math.sin(angle)) };
};

export interface Solar {
  base: Shape[];
  marks: PointMark<OrbitId>[];
}

/** The planets seen from above, to scale, and the line of sight from the Earth to one of them. */
export function solarShapes(
  orbits: Orbit[],
  view: SolarView,
  sight: { id: OrbitId; lon: number } | null,
  earth: [number, number],
  small = false,
): Solar {
  const mark = small ? 18 : 14;
  const size = small ? 18 : 12;
  const scale = SCALE[view];
  const at = ([x, y]: [number, number]) => ({ x: round(x * scale), y: round(-y * scale) });

  const base: Shape[] = [EDGE, RING].map((r): Shape => ({
    kind: "circle",
    x: 0,
    y: 0,
    r,
    tone: "faint",
    width: 1,
  }));
  SIGN_GLYPHS.forEach((glyph, i) => {
    const from = onRing(i * 30, RING);
    const to = onRing(i * 30, EDGE);
    base.push(
      { kind: "line", x1: from.x, y1: from.y, x2: to.x, y2: to.y, tone: "faint", width: 1 },
      { kind: "glyph", glyph, ...onRing(i * 30 + 15, 275), size: 18, tone: "muted" },
    );
  });
  for (const { path } of orbits) {
    const line = path.map((point) => at(point)).map(({ x, y }) => `${x} ${y}`);
    base.push({ kind: "path", d: `M${line.join("L")}Z`, tone: "faint", width: 1 });
  }
  const sun = view === "inner" ? 13 : 6;
  base.push(
    { kind: "circle", x: 0, y: 0, r: sun, tone: "bone", width: 1, fill: "plate" },
    {
      kind: "glyph",
      glyph: PLANET_GLYPHS.Sun,
      x: 0,
      y: 0,
      size: sun === 13 ? 18 : 8,
      tone: "bone",
    },
  );

  const sightline: { x: number; y: number }[] = [];
  if (sight) {
    const angle = (sight.lon * Math.PI) / 180;
    const [dx, dy] = [Math.cos(angle), -Math.sin(angle)];
    const from = at(earth);
    // From the Earth through the planet to the circle of the signs.
    const b = from.x * dx + from.y * dy;
    const length = -b + Math.sqrt(b * b - (from.x ** 2 + from.y ** 2 - RING ** 2));
    const end = onRing(sight.lon, RING);
    for (let r = 0; r < length; r += 6)
      sightline.push({ x: from.x + dx * r, y: from.y + dy * r }, { x: dx * r, y: dy * r });
    base.push(
      {
        kind: "line",
        x1: from.x,
        y1: from.y,
        x2: round(from.x + dx * length),
        y2: round(from.y + dy * length),
        tone: "azure",
        width: 1.6,
      },
      {
        kind: "line",
        x1: 0,
        y1: 0,
        x2: end.x,
        y2: end.y,
        tone: "azure",
        width: 1.2,
        dash: [5, 6],
      },
      { kind: "circle", ...end, r: 4, tone: "azure", width: 0, fill: "azure" },
    );
  }

  const placed = nudge(
    orbits.map(({ id, at: position }) => ({ id, ...at(position) })),
    2 * mark,
    RING,
  );
  const obstacles = [
    ...placed.map(({ x, y }) => ({ x, y, w: 2 * mark, h: 2 * mark })),
    { x: 0, y: 0, w: 2 * sun, h: 2 * sun },
  ];
  const marks = placed.map(({ id, x, y, from }): PointMark<OrbitId> => {
    const name = ORBIT_NAMES[id];
    const label = { w: name.length * size * 0.62, h: size + 2 };
    const places = [
      { x, y: y + mark + 2 + size * 0.7 },
      { x, y: y - mark - 2 - size * 0.7 },
      { x: x + mark + 5 + label.w / 2, y },
      { x: x - mark - 5 - label.w / 2, y },
    ].map((center) => {
      const reach = Math.hypot(Math.abs(center.x) + label.w / 2, Math.abs(center.y) + label.h / 2);
      const hits = obstacles.filter(
        (other) =>
          Math.abs(other.x - center.x) < (other.w + label.w) / 2 &&
          Math.abs(other.y - center.y) < (other.h + label.h) / 2,
      );
      const crossed = sightline.some(
        (point) =>
          Math.abs(point.x - center.x) < label.w / 2 && Math.abs(point.y - center.y) < label.h / 2,
      );
      return { ...center, cost: hits.length + (reach > RING ? 0.5 : 0) + (crossed ? 0.4 : 0) };
    });
    const best = places.reduce((a, b) => (b.cost < a.cost ? b : a));
    obstacles.push({ x: best.x, y: best.y, ...label });

    const on = id === sight?.id;
    const symbol: Shape[] =
      id === "Earth"
        ? [
            { kind: "circle", x, y, r: 7, tone: "bone", width: 1 },
            {
              kind: "path",
              d: `M${round(x - 7)} ${y}H${round(x + 7)}M${x} ${round(y - 7)}V${round(y + 7)}`,
              tone: "bone",
              width: 1,
            },
          ]
        : [
            {
              kind: "glyph",
              glyph: PLANET_GLYPHS[id],
              x,
              y,
              size: small ? 24 : 18,
              tone: on ? "azure" : "bone",
            },
          ];
    return {
      id,
      x,
      y,
      shapes: [
        ...leader(from, { x, y }),
        {
          kind: "circle",
          x,
          y,
          r: mark,
          tone: on ? "azure" : "faint",
          width: on ? 2 : 1,
          fill: "ink",
        },
        ...symbol,
        {
          kind: "text",
          text: name,
          x: round(best.x),
          y: round(best.y + size * 0.35),
          size,
          tone: "muted",
          font: "ui",
          weight: 500,
          anchor: "middle",
        },
      ],
    };
  });
  return { base, marks };
}
