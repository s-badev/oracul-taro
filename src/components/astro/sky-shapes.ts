import { CONSTELLATION_NAMES, LABELLED } from "@/data/astro-constellations";
import { PLANET_GLYPHS } from "@/data/astro-glyphs";
import { eclipticOver, starTurner, type BodyId, type Direction } from "@/lib/astro";
import type { StarMap } from "@/lib/astro-stars";
import { dots, nudge, round, type PointMark, type Shape } from "./shapes";

/** Radius of the horizon; the drawing is centred on the zenith. */
const HORIZON = 360;

interface Place {
  x: number;
  y: number;
}

/** Looking up: north on top, east on the left, height measured evenly from the horizon inwards. */
const project = (alt: number, az: number): Place => {
  const r = (HORIZON * (90 - alt)) / 90;
  const angle = (az * Math.PI) / 180;
  return { x: -r * Math.sin(angle), y: -r * Math.cos(angle) };
};
const fromDirection = ([north, west, up]: Direction) =>
  project(
    (Math.asin(Math.max(-1, Math.min(1, up))) * 180) / Math.PI,
    (Math.atan2(-west, north) * 180) / Math.PI,
  );

/** The parts of a line that are above the horizon, cut exactly where it crosses it. */
function above(points: Direction[]) {
  let d = "";
  let drawing = false;
  const move = (point: Direction) => {
    const { x, y } = fromDirection(point);
    d += `${drawing ? "L" : "M"}${round(x)} ${round(y)}`;
    drawing = true;
  };
  points.forEach((point, i) => {
    const previous = points[i - 1];
    if (previous && previous[2] > 0 !== point[2] > 0) {
      const part = previous[2] / (previous[2] - point[2]);
      move(previous.map((value, k) => value + (point[k]! - value) * part) as unknown as Direction);
    }
    if (point[2] > 0) move(point);
    else drawing = false;
  });
  return d;
}

interface Box extends Place {
  w: number;
  h: number;
}
const overlaps = (a: Box, b: Box) =>
  Math.abs(a.x - b.x) < (a.w + b.w) / 2 && Math.abs(a.y - b.y) < (a.h + b.h) / 2;

/** Moves a name towards the zenith until it is inside the circle of the horizon. */
function inside(box: Box): Box | null {
  for (let part = 1; part > 0.75; part -= 0.02) {
    const moved = { ...box, x: box.x * part, y: box.y * part };
    if (Math.hypot(Math.abs(moved.x) + box.w / 2, Math.abs(moved.y) + box.h / 2) < HORIZON - 6)
      return moved;
  }
  return null;
}

/** What does not depend on the stars: they arrive later, and may not arrive at all. */
export interface Dome {
  under: Shape[];
  over: Shape[];
  marks: PointMark<BodyId>[];
  /** Radius of the circle around a symbol. */
  mark: number;
}

export function domeShapes(
  { utc, lat, lon }: { utc: number; lat: number; lon: number },
  bodies: { id: BodyId; alt: number; az: number }[],
  stars: StarMap | null,
  small = false,
): Dome {
  const mark = small ? 25 : 17;
  const size = small ? 22 : 14;
  const under: Shape[] = [
    { kind: "circle", x: 0, y: 0, r: HORIZON, tone: "bone", width: 1.5, fill: "plate" },
    { kind: "circle", x: 0, y: 0, r: HORIZON + 8, tone: "faint", width: 1 },
    ...[240, 120].map((r): Shape => ({
      kind: "circle",
      x: 0,
      y: 0,
      r,
      tone: "faint",
      width: 0.8,
      dash: [2, 5],
    })),
  ];
  const up = bodies
    .filter(({ alt }) => alt > 0)
    .map(({ id, alt, az }) => ({ id, ...project(alt, az) }));
  const marks = nudge(up, 2 * mark, HORIZON - 6);

  if (stars) {
    const turn = starTurner(utc, lat, lon);
    under.push({
      kind: "path",
      d: stars.lines
        .map((line) =>
          above(
            Array.from({ length: line.length / 2 }, (_, i) => turn(line[2 * i]!, line[2 * i + 1]!)),
          ),
        )
        .join(""),
      tone: "faint",
      width: 1.2,
    });
    // One line of dots for each size, so that 800 stars are some forty elements.
    const sizes = new Map<number, Place[]>();
    for (const [ra, dec, magnitude] of stars.stars) {
      const direction = turn(ra, dec);
      if (direction[2] <= 0) continue;
      const step = Math.round(magnitude * 10) / 10;
      sizes.set(step, [...(sizes.get(step) ?? []), fromDirection(direction)]);
    }
    for (const [magnitude, points] of sizes)
      under.push({
        kind: "path",
        d: dots(points),
        tone: "bone",
        width: round(2 * Math.max(0.7, (5.4 - magnitude) * 0.72)),
        opacity: magnitude < 3 ? 0.95 : 0.55,
        round: true,
      });
  }

  const ring = eclipticOver(utc, lat, lon);
  // Starting under the horizon keeps the visible half in one piece.
  const start = Math.max(
    0,
    ring.findIndex(([, , height]) => height <= 0),
  );
  under.push({
    kind: "path",
    d: above([...ring.slice(start), ...ring.slice(0, start + 1)]),
    tone: "azure",
    width: 1.2,
    dash: [7, 6],
  });

  if (stars) {
    const turn = starTurner(utc, lat, lon);
    const taken: Box[] = marks.map(({ x, y }) => ({ x, y, w: 2 * mark, h: 2 * mark }));
    const names = LABELLED.map((code) => {
      const direction = turn(...stars.names[code]!);
      return { text: CONSTELLATION_NAMES[code]!.toUpperCase(), direction };
    })
      .filter(({ direction }) => direction[2] > Math.sin((9 * Math.PI) / 180))
      .sort((a, b) => b.direction[2] - a.direction[2]);
    for (const { text, direction } of names) {
      const at = fromDirection(direction);
      const box = inside({ x: at.x, y: at.y, w: text.length * size * 0.78, h: size + 8 });
      if (!box || taken.some((other) => overlaps(box, other))) continue;
      taken.push(box);
      under.push({
        kind: "text",
        text,
        x: round(box.x),
        y: round(box.y + size * 0.35),
        size,
        tone: "muted",
        font: "ui",
        weight: 500,
        anchor: "middle",
        spacing: size * 0.08,
      });
    }
  }

  const letter = (text: string, x: number, y: number): Shape => ({
    kind: "text",
    text,
    x,
    y,
    size: small ? 24 : 17,
    tone: "bone",
    font: "ui",
    weight: 700,
    anchor: "middle",
  });
  return {
    under,
    over: [letter("С", 0, -380), letter("Ю", 0, 392), letter("И", -384, 5), letter("З", 384, 5)],
    mark,
    marks: marks.map(({ id, x, y, from }) => ({
      id,
      x,
      y,
      shapes: [
        ...leader(from, { x, y }),
        { kind: "circle", x, y, r: mark, tone: "faint", width: 1, fill: "ink" },
        { kind: "glyph", glyph: PLANET_GLYPHS[id], x, y, size: small ? 32 : 22, tone: "azure" },
      ],
    })),
  };
}

/** A thread from a displaced symbol back to its true place. */
export function leader(from: Place, to: Place): Shape[] {
  if (Math.hypot(to.x - from.x, to.y - from.y) <= 6) return [];
  const [x, y] = [round(from.x), round(from.y)];
  return [
    { kind: "line", x1: x, y1: y, x2: to.x, y2: to.y, tone: "azure", width: 0.8 },
    { kind: "circle", x, y, r: 3, tone: "azure", width: 0, fill: "azure" },
  ];
}
