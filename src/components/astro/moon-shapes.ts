import { phaseName } from "@/lib/astro-view";
import type { MoonMonth } from "@/lib/astro";
import { SHARE_SIZE, dots, round, type Shape } from "./shapes";

/** Seas as [x, y, half width, half height] and craters as [x, y, radius], in Moon radii. */
const SEAS = [
  [-0.55, -0.05, 0.24, 0.42],
  [-0.25, -0.45, 0.27, 0.22],
  [0.18, -0.42, 0.16, 0.15],
  [0.34, -0.15, 0.22, 0.17],
  [0.62, -0.24, 0.09, 0.12],
  [0.55, 0.1, 0.14, 0.2],
  [0.34, 0.24, 0.11, 0.11],
  [-0.18, 0.34, 0.17, 0.14],
  [-0.45, 0.4, 0.1, 0.1],
  [0.02, -0.12, 0.09, 0.07],
  [-0.05, -0.72, 0.4, 0.06],
] as const;
const CRATERS = [
  [-0.02, 0.72, 0.07],
  [-0.36, -0.14, 0.045],
  [-0.55, 0.13, 0.035],
  [0.1, 0.55, 0.04],
  [-0.3, 0.66, 0.05],
  [0.2, 0.7, 0.03],
] as const;

/** The seas as fixed dots, the same on every drawing. */
const SEA_DOTS = (() => {
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  return SEAS.flatMap(([x, y, a, b]) =>
    Array.from({ length: Math.round(a * b * 3400) }, () => {
      const angle = random() * 2 * Math.PI;
      const r = Math.sqrt(random());
      return { x: x + Math.cos(angle) * r * a, y: y + Math.sin(angle) * r * b };
    }),
  );
})();

/**
 * The hatching of the dark side: the lines x + y = c, cut where they cross the limb and the
 * terminator. Cutting them here instead of with a clipPath leaves the drawing without ids.
 */
function hatch(cx: number, cy: number, R: number, phase: number, step: number) {
  const waning = phase > 180;
  // The terminator is the half ellipse x = k·√(R² − y²).
  const k = Math.cos((phase * Math.PI) / 180) * (waning ? -1 : 1);
  const isDark = (x: number, y: number) => {
    const edge = Math.sqrt(Math.max(0, R * R - y * y));
    return Math.abs(x) <= edge && (waning ? x >= k * edge : x <= k * edge);
  };
  let d = "";
  for (let c = -2 * R; c <= 2 * R; c += step) {
    const cuts = [1, k * k].flatMap((squeeze) => {
      const root = squeeze * ((1 + squeeze) * R * R - c * c);
      if (root < 0) return [];
      return [-1, 1].map((sign) => (c + sign * Math.sqrt(root)) / (1 + squeeze));
    });
    const ys = cuts.sort((a, b) => a - b);
    ys.slice(1).forEach((y2, i) => {
      const y1 = ys[i]!;
      const middle = (y1 + y2) / 2;
      if (y2 - y1 < 0.2 || !isDark(c - middle, middle)) return;
      d += `M${round(cx + c - y1)} ${round(cy + y1)}L${round(cx + c - y2)} ${round(cy + y2)}`;
    });
  }
  return d;
}

/** The disc at a given phase, lit on the right while waxing. `unit` scales lines and hatching. */
export function moonDisc(
  cx: number,
  cy: number,
  R: number,
  phase: number,
  { detail = false, unit = 1 }: { detail?: boolean; unit?: number } = {},
): Shape[] {
  const at = (x: number, y: number) => ({ x: round(cx + x * R), y: round(cy + y * R) });
  const waning = phase > 180;
  const cos = Math.cos((phase * Math.PI) / 180);
  const gibbous = cos < 0;
  const [top, bottom] = [at(0, -1), at(0, 1)];
  const limb = waning ? 1 : 0;
  const back = waning === gibbous ? 0 : 1;
  const dark =
    `M${top.x} ${top.y}A${R} ${R} 0 0 ${limb} ${bottom.x} ${bottom.y}` +
    `A${round(Math.abs(cos) * R)} ${R} 0 0 ${back} ${top.x} ${top.y}Z`;

  const shapes: Shape[] = [
    { kind: "circle", x: cx, y: cy, r: R, tone: "lit", width: 0, fill: "lit" },
  ];
  if (detail) {
    const [x, y] = CRATERS[0];
    const rays = Array.from({ length: 8 }, (_, i) => {
      const angle = i * 0.785 + 0.4;
      const a = at(x + Math.cos(angle) * 0.1, y + Math.sin(angle) * 0.1);
      const b = at(x + Math.cos(angle) * 0.22, y + Math.sin(angle) * 0.22);
      return `M${a.x} ${a.y}L${b.x} ${b.y}`;
    }).join("");
    shapes.push(
      {
        kind: "path",
        d: dots(SEA_DOTS.map((dot) => at(dot.x, dot.y))),
        tone: "mare",
        width: round(R / 95),
        round: true,
      },
      ...CRATERS.map(([x, y, r]): Shape => ({
        kind: "circle",
        ...at(x, y),
        r: round(r * R),
        tone: "mare",
        width: unit,
      })),
      { kind: "path", d: rays, tone: "mare", width: unit },
    );
  }
  shapes.push(
    { kind: "path", d: dark, tone: "shade", width: 0, filled: true },
    {
      kind: "path",
      d: hatch(cx, cy, R, phase, (detail ? 7 : 4) * unit),
      tone: "hatch",
      width: unit,
    },
    { kind: "circle", x: cx, y: cy, r: R, tone: "bone", width: 1.2 * unit },
  );
  return shapes;
}

const QUARTERS = [0, 90, 180, 270, 360];

/** The lunar month as a line with its quarters and the chosen day on it. */
export function monthLine(
  month: MoonMonth,
  quarterDates: string[],
  date: string,
  small = false,
): Shape[] {
  const length = month.quarters[4]!.day;
  const at = (day: number) => round(30 + (day / length) * 460);
  const text = (value: string, x: number, y: number, marked = false): Shape => ({
    kind: "text",
    text: value,
    x,
    y,
    size: (marked ? 12 : 11) + (small ? 4 : 0),
    tone: marked ? "azure" : "muted",
    font: "ui",
    weight: marked ? 700 : 500,
    anchor: "middle",
  });
  const x = at(month.age);
  return [
    { kind: "line", x1: 30, x2: 490, y1: 52, y2: 52, tone: "faint", width: 1 },
    ...month.quarters.flatMap(({ day }, i) => [
      ...moonDisc(at(day), 52, 13, QUARTERS[i]!),
      text(quarterDates[i]!, at(day), small ? 89 : 86),
    ]),
    { kind: "line", x1: x, x2: x, y1: 22, y2: 66, tone: "azure", width: 2 },
    text(date, x, 14, true),
  ];
}

/** The second share picture: the phase alone, without a date, an hour or a place. */
export function moonShareShapes(month: MoonMonth): Shape[] {
  const text = (
    value: string,
    y: number,
    size: number,
    tone: "bone" | "muted" | "azure",
    font: "display" | "ui",
    spacing?: number,
  ): Shape => ({
    kind: "text",
    text: value,
    x: SHARE_SIZE.width / 2,
    y,
    size,
    tone,
    font,
    weight: 500,
    anchor: "middle",
    ...(spacing ? { spacing } : {}),
  });
  return [
    { kind: "frame", x: 36, y: 36, w: 1008, h: 1278, tone: "muted", width: 3 },
    { kind: "frame", x: 54, y: 54, w: 972, h: 1242, tone: "faint", width: 3 },
    text("ОРАКУЛ", 162, 66, "bone", "display"),
    text("луната в моя ден", 228, 42, "muted", "display", 4.2),
    ...moonDisc(540, 636, 324, month.phase, { detail: true, unit: 3 }),
    text(phaseName(month), 1104, 69, "bone", "display"),
    text("oracul-taro.lovable.app", 1242, 33, "azure", "ui", 2),
  ];
}
