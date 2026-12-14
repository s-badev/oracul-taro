import { PLANET_GLYPHS, SIGN_GLYPHS, type Glyph } from "@/data/astro-glyphs";
import { norm, type Chart, type PlanetId } from "@/lib/astro";
import type { PickId } from "@/lib/astro-reading";
import { POINT_NAMES, SIGN_NAMES, lonOf, pointOf } from "@/lib/astro-view";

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

export interface PointMark {
  id: PickId;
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
  { small = false, selected }: { small?: boolean; selected?: PickId },
): { base: Shape[]; planets: PointMark[]; asc: PointMark | null } {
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

  let ascMark: PointMark | null = null;
  const { cusps, asc, mc } = chart;
  if (cusps && asc && mc) {
    cusps.forEach((cusp, i) => {
      base.push(line(cusp, 140, 262));
      const middle = at(cusp + norm(cusps[(i + 1) % 12]! - cusp) / 2, 154);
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
    const label = (text: "ASC" | "MC", { x, y }: { x: number; y: number }): Shape => ({
      kind: "text",
      text,
      x,
      y: y + 4,
      size: 12,
      tone: "azure",
      font: "ui",
      weight: 700,
      anchor: "middle",
    });
    base.push(label("MC", at(mc.lon, 328)));
    const center = at(asc.lon, 328);
    ascMark = { id: "ASC", ...center, shapes: [label("ASC", center)] };
  }

  for (const { a, b, type } of chart.aspects
    .filter((aspect) => aspect.type !== "conjunction")
    .slice(0, 14)) {
    const from = at(lonOf(chart, a), 140);
    const to = at(lonOf(chart, b), 140);
    const active = a === selected || b === selected;
    base.push({
      kind: "line",
      x1: from.x,
      y1: from.y,
      x2: to.x,
      y2: to.y,
      tone: active ? "azure" : "bone",
      width: active ? 1.8 : 0.8,
      opacity: active ? 1 : 0.22,
      aspect: true,
      ...(type === "square" || type === "opposition" ? { dash: 5 } : {}),
    });
  }

  const planets = spread(chart.points, small ? 11 : 9).map(({ id, lon, at: shown }): PointMark => {
    base.push(line(lon, 262, 256, "azure", 1.4), line(lon, 262, 245, "faint", 1, shown));
    const center = at(shown, 228);
    const shapes: Shape[] = [
      {
        kind: "glyph",
        glyph: PLANET_GLYPHS[id],
        ...center,
        size: small ? 30 : 21,
        tone: id === selected ? "azure" : "bone",
      },
    ];
    if (!small) {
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

  return { base, planets, asc: ascMark };
}

export const SHARE_SIZE = { width: 1080, height: 1350 };

/** The share picture. It carries signs only: no wheel, date, hour or city. */
export function shareShapes(chart: Chart): Shape[] {
  const text = (
    value: string,
    y: number,
    size: number,
    tone: Tone,
    font: "display" | "ui",
  ): Shape => ({
    kind: "text",
    text: value,
    x: 540,
    y,
    size,
    tone,
    font,
    weight: 500,
    anchor: "middle",
    ...(size < 40 ? { spacing: 3 } : {}),
  });
  const line = (y: number): Shape => ({
    kind: "line",
    x1: 200,
    x2: 880,
    y1: y,
    y2: y,
    tone: "faint",
    width: 2,
  });

  const blocks = (["Sun", "Moon"] as const).map((id) => {
    const { sign, signChange } = pointOf(chart, id)!;
    return { label: POINT_NAMES[id], signs: signChange ?? [sign] };
  });
  if (chart.asc) blocks.push({ label: POINT_NAMES.ASC, signs: [chart.asc.sign] });
  const [first, step] = blocks.length === 3 ? [232, 340] : [350, 420];

  return [
    { kind: "frame", x: 36, y: 36, w: 1008, h: 1278, tone: "bone", width: 2 },
    { kind: "frame", x: 50, y: 50, w: 980, h: 1250, tone: "faint", width: 2 },
    text("ОРАКУЛ", 140, 54, "bone", "display"),
    text("моето небе при раждането", 186, 34, "muted", "display"),
    ...blocks.flatMap(({ label, signs }, i): Shape[] => {
      const top = first + i * step;
      return [
        ...(i > 0 ? [line(top - (step - 300) / 2)] : []),
        // Two symbols when the birth time is unknown and the sign changes that day.
        ...signs.map((sign, j): Shape => ({
          kind: "glyph",
          glyph: SIGN_GLYPHS[sign]!,
          x: 540 + (j - (signs.length - 1) / 2) * 190,
          y: top + 86,
          size: 116,
          tone: "azure",
        })),
        text(label, top + 196, 30, "muted", "ui"),
        text(signs.map((sign) => SIGN_NAMES[sign]).join(" или "), top + 270, 80, "bone", "display"),
      ];
    }),
    text("oracul-taro.lovable.app", 1270, 26, "azure", "ui"),
  ];
}
