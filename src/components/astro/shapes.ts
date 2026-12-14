import { PLANET_GLYPHS, SIGN_GLYPHS, type Glyph } from "@/data/astro-glyphs";
import { norm, type Chart, type PlanetId } from "@/lib/astro";
import { SIGN_NAMES, lonOf, pointOf, signNames } from "@/lib/astro-view";

export type Tone = "ink" | "bone" | "muted" | "faint" | "azure";

/**
 * Drawing instructions shared by the page (SVG) and the downloadable picture (canvas), so that the
 * two cannot drift apart.
 */
export type Shape =
  | {
      kind: "line";
      x1: number;
      y1: number;
      x2: number;
      y2: number;
      tone: Tone;
      width: number;
      opacity?: number;
      dash?: number;
      aspect?: boolean;
    }
  | { kind: "circle"; x: number; y: number; r: number; tone: Tone; width: number }
  | { kind: "frame"; x: number; y: number; w: number; h: number; tone: Tone; width: number }
  | { kind: "glyph"; glyph: Glyph; x: number; y: number; size: number; tone: Tone }
  | {
      kind: "text";
      text: string;
      x: number;
      y: number;
      size: number;
      tone: Tone;
      font: "display" | "ui";
      weight: 500 | 700;
      anchor: "start" | "middle" | "end";
      spacing?: number;
    };

export interface PlanetMark {
  id: PlanetId;
  x: number;
  y: number;
  shapes: Shape[];
}

const CENTER = 320;
const NUMERALS = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];

/** Rounded so that the server and the browser print the same markup. */
const round = (x: number) => Math.round(x * 100) / 100;

/**
 * Pushes neighbouring symbols apart until they are at least `gap` degrees from each other. Positions
 * stay unwrapped while they move, so a crowded group can never swap order and end up overlapping.
 */
function spread(items: { id: PlanetId; lon: number }[], gap: number) {
  const marks = items.map((item) => ({ ...item, at: item.lon })).sort((a, b) => a.at - b.at);
  for (let pass = 0; pass < 500; pass++) {
    let moved = false;
    marks.forEach((mark, i) => {
      const next = marks[(i + 1) % marks.length]!;
      const distance = next.at - mark.at + (i === marks.length - 1 ? 360 : 0);
      if (distance >= gap - 0.01) return;
      const push = (gap - distance) / 2;
      mark.at -= push;
      next.at += push;
      moved = true;
    });
    if (!moved) break;
  }
  return marks;
}

export function wheelShapes(
  chart: Chart,
  {
    mini = false,
    small = false,
    selected,
  }: { mini?: boolean; small?: boolean; selected?: PlanetId },
): { base: Shape[]; planets: PlanetMark[] } {
  const base: Shape[] = [];
  const start = chart.asc?.lon ?? 0;
  const at = (lon: number, r: number) => {
    const angle = ((180 + lon - start) * Math.PI) / 180;
    return { x: round(CENTER + r * Math.cos(angle)), y: round(CENTER - r * Math.sin(angle)) };
  };
  const line = (
    lon: number,
    from: number,
    to: number,
    tone: Tone = "faint",
    width = 1,
    end = lon,
  ): Shape => {
    const a = at(lon, from);
    const b = at(end, to);
    return { kind: "line", x1: a.x, y1: a.y, x2: b.x, y2: b.y, tone, width };
  };
  const ring = (r: number, tone: Tone = "faint", width = 1) =>
    base.push({ kind: "circle", x: CENTER, y: CENTER, r, tone, width });

  ring(312, "bone");
  ring(306);
  ring(262, "bone", 0.8);
  for (let d = 0; d < 360; d++)
    base.push(
      line(d, 306, d % 10 === 0 ? 294 : d % 5 === 0 ? 298 : 301, "muted", d % 10 === 0 ? 1.2 : 0.6),
    );
  SIGN_GLYPHS.forEach((glyph, i) => {
    base.push(line(i * 30, 262, 306, "muted"));
    base.push({ kind: "glyph", glyph, ...at(i * 30 + 15, 279), size: 23, tone: "bone" });
  });
  ring(140);

  const { cusps, asc, mc } = chart;
  if (cusps && asc && mc) {
    cusps.forEach((cusp, i) => {
      base.push(line(cusp, 140, 262));
      const middle = at(cusp + norm(cusps[(i + 1) % 12]! - cusp) / 2, 154);
      if (!mini)
        base.push({
          kind: "text",
          text: NUMERALS[i]!,
          x: middle.x,
          y: middle.y + 4,
          size: 12,
          tone: "muted",
          font: "display",
          weight: 500,
          anchor: "middle",
        });
    });
    // With whole signs the axes do not fall on cusps, so they are drawn from the angles.
    for (const lon of [asc.lon, asc.lon + 180, mc.lon, mc.lon + 180])
      base.push(line(lon, 140, 262, "bone", 1.6));
    ring(168);
    if (!mini)
      for (const [text, lon] of [
        ["ASC", asc.lon],
        ["MC", mc.lon],
      ] as const) {
        const label = at(lon, 328);
        base.push({
          kind: "text",
          text,
          x: label.x,
          y: label.y + 4,
          size: 12,
          tone: "azure",
          font: "ui",
          weight: 700,
          anchor: "middle",
        });
      }
  }

  for (const { a, b, type } of chart.aspects
    .filter((aspect) => aspect.type !== "conjunction")
    .slice(0, mini ? 8 : 14)) {
    const from = at(lonOf(chart, a), 140);
    const to = at(lonOf(chart, b), 140);
    const active = !mini && (a === selected || b === selected);
    base.push({
      kind: "line",
      x1: from.x,
      y1: from.y,
      x2: to.x,
      y2: to.y,
      tone: active ? "azure" : "bone",
      width: active ? 1.8 : 0.8,
      opacity: mini ? 0.55 : active ? 1 : 0.22,
      aspect: true,
      ...(type === "square" || type === "opposition" ? { dash: 5 } : {}),
    });
  }

  const planets = spread(chart.points, small ? 11 : 9).map(({ id, lon, at: shown }): PlanetMark => {
    base.push(line(lon, 262, 256, "azure", 1.4), line(lon, 262, 245, "faint", 1, shown));
    const center = at(shown, 228);
    const shapes: Shape[] = [
      {
        kind: "glyph",
        glyph: PLANET_GLYPHS[id],
        ...center,
        size: mini ? 26 : small ? 30 : 21,
        tone: id === selected && !mini ? "azure" : "bone",
      },
    ];
    if (!mini && !small) {
      const label = at(shown, 196);
      const point = pointOf(chart, id)!;
      shapes.push({
        kind: "text",
        text: `${Math.floor(point.degree)}°${point.retrograde ? " R" : ""}`,
        x: label.x,
        y: label.y + 4,
        size: 11,
        tone: "muted",
        font: "ui",
        weight: 500,
        anchor: "middle",
      });
    }
    return { id, ...center, shapes };
  });

  return { base, planets };
}

export const SHARE_SIZE = { width: 1080, height: 1350 };
const SHARE_WHEEL = { x: 540, y: 570, scale: 1.05 };

const place = (shape: Shape): Shape => {
  const { x, y, scale } = SHARE_WHEEL;
  const px = (value: number) => round(x + (value - CENTER) * scale);
  const py = (value: number) => round(y + (value - CENTER) * scale);
  switch (shape.kind) {
    case "line":
      return {
        ...shape,
        x1: px(shape.x1),
        y1: py(shape.y1),
        x2: px(shape.x2),
        y2: py(shape.y2),
        width: shape.width * scale,
        ...(shape.dash ? { dash: shape.dash * scale } : {}),
      };
    case "circle":
      return {
        ...shape,
        x: px(shape.x),
        y: py(shape.y),
        r: shape.r * scale,
        width: shape.width * scale,
      };
    case "glyph":
    case "text":
      return { ...shape, x: px(shape.x), y: py(shape.y), size: shape.size * scale };
    case "frame":
      return shape;
  }
};

/** The share picture. It carries signs and the small wheel, never the date, hour or city. */
export function shareShapes(chart: Chart): Shape[] {
  const text = (
    value: string,
    x: number,
    y: number,
    size: number,
    tone: Tone,
    font: "display" | "ui",
    anchor: "start" | "middle" | "end" = "middle",
  ): Shape => ({
    kind: "text",
    text: value,
    x,
    y,
    size,
    tone,
    font,
    weight: 500,
    anchor,
    ...(anchor === "middle" && size < 40 ? { spacing: 3 } : {}),
  });
  const { base, planets } = wheelShapes(chart, { mini: true });
  const rows: [string, string][] = [
    ["Слънце", signNames(pointOf(chart, "Sun")!)],
    ["Луна", signNames(pointOf(chart, "Moon")!)],
  ];
  if (chart.asc) rows.push(["Асцендент", SIGN_NAMES[chart.asc.sign]!]);

  return [
    { kind: "frame", x: 36, y: 36, w: 1008, h: 1278, tone: "bone", width: 2 },
    { kind: "frame", x: 50, y: 50, w: 980, h: 1250, tone: "faint", width: 2 },
    text("ОРАКУЛ", 540, 140, 54, "bone", "display"),
    text("моето небе при раждането", 540, 186, 34, "muted", "display"),
    ...[...base, ...planets.flatMap((planet) => planet.shapes)].map(place),
    ...rows.flatMap(([label, value], i): Shape[] => {
      const y = 1010 + i * 78;
      return [
        text(label, 200, y, 32, "muted", "ui", "start"),
        text(value, 880, y, 58, "bone", "display", "end"),
        { kind: "line", x1: 200, x2: 880, y1: y + 22, y2: y + 22, tone: "faint", width: 2 },
      ];
    }),
    text("oracul-taro.lovable.app", 540, 1270, 26, "azure", "ui"),
  ];
}
