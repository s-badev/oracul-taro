import type { Chart } from "@/lib/astro";
import { SHARE_SIZE, shareShapes, type Shape, type Tone } from "./shapes";

const FAMILY = {
  display: '"Cormorant Garamond"',
  ui: "Manrope",
};
const VARIABLE: Record<Tone, string> = {
  ink: "--background",
  bone: "--foreground",
  muted: "--muted-foreground",
  faint: "--border",
  azure: "--gold",
};

const fontOf = (shape: Extract<Shape, { kind: "text" }>) =>
  `${shape.weight} ${shape.size}px ${FAMILY[shape.font]}`;

/** Canvas silently falls back to a system font, so every face has to be loaded beforehand. */
async function loadFonts(shapes: Shape[]) {
  await Promise.all(
    shapes.map(async (shape) => {
      if (shape.kind !== "text") return;
      const faces = await document.fonts.load(fontOf(shape), shape.text);
      if (faces.length === 0) throw new Error(`Font unavailable: ${FAMILY[shape.font]}`);
    }),
  );
}

function draw(context: CanvasRenderingContext2D, shape: Shape, color: Record<Tone, string>) {
  context.save();
  context.strokeStyle = context.fillStyle = color[shape.tone];
  if ("width" in shape) context.lineWidth = shape.width;
  switch (shape.kind) {
    case "line":
      context.globalAlpha = shape.opacity ?? 1;
      if (shape.dash) context.setLineDash([shape.dash, shape.dash]);
      context.beginPath();
      context.moveTo(shape.x1, shape.y1);
      context.lineTo(shape.x2, shape.y2);
      context.stroke();
      break;
    case "circle":
      context.beginPath();
      context.arc(shape.x, shape.y, shape.r, 0, Math.PI * 2);
      context.stroke();
      break;
    case "frame":
      context.strokeRect(shape.x, shape.y, shape.w, shape.h);
      break;
    case "glyph": {
      const scale = shape.size / shape.glyph.s;
      context.translate(shape.x, shape.y);
      context.scale(scale, -scale);
      context.translate(-shape.glyph.cx, -shape.glyph.cy);
      context.fill(new Path2D(shape.glyph.d));
      break;
    }
    case "text":
      context.font = fontOf(shape);
      context.textAlign = shape.anchor === "middle" ? "center" : shape.anchor;
      if (shape.spacing) context.letterSpacing = `${shape.spacing}px`;
      context.fillText(shape.text, shape.x, shape.y);
      break;
  }
  context.restore();
}

/** Draws the share picture to a PNG. `themed` is any element inside the night palette. */
export async function renderShareImage(chart: Chart, themed: Element): Promise<File> {
  const shapes = shareShapes(chart);
  await loadFonts(shapes);

  const style = getComputedStyle(themed);
  const color = Object.fromEntries(
    Object.entries(VARIABLE).map(([tone, name]) => [tone, style.getPropertyValue(name).trim()]),
  ) as Record<Tone, string>;

  const canvas = document.createElement("canvas");
  canvas.width = SHARE_SIZE.width;
  canvas.height = SHARE_SIZE.height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas is unavailable");
  context.fillStyle = color.ink;
  context.fillRect(0, 0, canvas.width, canvas.height);
  for (const shape of shapes) draw(context, shape, color);

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("The picture could not be encoded");
  return new File([blob], "oracul-moeto-nebe.png", { type: "image/png" });
}
