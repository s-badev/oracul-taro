import type { Glyph } from "@/data/astro-glyphs";
import { dashes, type Shape, type Tone } from "./shapes";

const COLOR: Record<Tone, string> = {
  ink: "var(--background)",
  bone: "var(--foreground)",
  muted: "var(--muted-foreground)",
  faint: "var(--border)",
  azure: "var(--gold)",
  plate: "var(--page)",
  lit: "var(--astro-lit)",
  mare: "var(--astro-mare)",
  shade: "var(--astro-shade)",
  hatch: "var(--astro-hatch)",
};
const FONT = { display: "var(--font-display)", ui: "var(--font-sans)" };

const glyphTransform = (glyph: Glyph, x: number, y: number, size: number) => {
  const scale = size / glyph.s;
  return `translate(${x} ${y}) scale(${scale} ${-scale}) translate(${-glyph.cx} ${-glyph.cy})`;
};

export function ShapeSvg({ shape }: { shape: Shape }) {
  switch (shape.kind) {
    case "line":
      return (
        <line
          x1={shape.x1}
          y1={shape.y1}
          x2={shape.x2}
          y2={shape.y2}
          stroke={COLOR[shape.tone]}
          strokeWidth={shape.width}
          opacity={shape.opacity}
          strokeDasharray={shape.dash && dashes(shape.dash).join(" ")}
          className={shape.aspect ? "astro-aspect" : undefined}
        />
      );
    case "circle":
      return (
        <circle
          cx={shape.x}
          cy={shape.y}
          r={shape.r}
          fill={shape.fill ? COLOR[shape.fill] : "none"}
          stroke={COLOR[shape.tone]}
          strokeWidth={shape.width}
          strokeDasharray={shape.dash && dashes(shape.dash).join(" ")}
        />
      );
    case "path":
      return shape.filled ? (
        <path d={shape.d} fill={COLOR[shape.tone]} opacity={shape.opacity} />
      ) : (
        <path
          d={shape.d}
          fill="none"
          stroke={COLOR[shape.tone]}
          strokeWidth={shape.width}
          strokeLinecap={shape.round ? "round" : undefined}
          strokeDasharray={shape.dash && dashes(shape.dash).join(" ")}
          opacity={shape.opacity}
        />
      );
    case "frame":
      return (
        <rect
          x={shape.x}
          y={shape.y}
          width={shape.w}
          height={shape.h}
          fill="none"
          stroke={COLOR[shape.tone]}
          strokeWidth={shape.width}
        />
      );
    case "glyph":
      return (
        <path
          d={shape.glyph.d}
          fill={COLOR[shape.tone]}
          transform={glyphTransform(shape.glyph, shape.x, shape.y, shape.size)}
        />
      );
    case "text":
      return (
        <text
          x={shape.x}
          y={shape.y}
          textAnchor={shape.anchor}
          fill={COLOR[shape.tone]}
          fontSize={shape.size}
          fontWeight={shape.weight}
          letterSpacing={shape.spacing}
          style={{ fontFamily: FONT[shape.font] }}
        >
          {shape.text}
        </text>
      );
  }
}

export const Shapes = ({ shapes }: { shapes: Shape[] }) =>
  shapes.map((shape, i) => <ShapeSvg key={i} shape={shape} />);

export function GlyphIcon({
  glyph,
  tone = "bone",
  className,
}: {
  glyph: Glyph;
  tone?: Tone;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 56 56" aria-hidden="true" className={className}>
      <path d={glyph.d} fill={COLOR[tone]} transform={glyphTransform(glyph, 28, 28, 56 * 0.82)} />
    </svg>
  );
}
