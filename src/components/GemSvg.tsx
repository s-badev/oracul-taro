import type { Crystal } from "@/data/crystals";

/** Engraved-style gem illustration; colours come from the stone's data. */
export function GemSvg({ crystal, className = "" }: { crystal: Crystal; className?: string }) {
  const [light, dark] = crystal.hue;
  const id = `g-${crystal.slug}`;
  const stroke = "var(--color-foreground)";
  const common = { stroke, strokeWidth: 1.1, strokeLinejoin: "round" as const };
  return (
    <svg viewBox="0 0 160 160" className={className} role="img" aria-label={crystal.name}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={light} />
          <stop offset="1" stopColor={dark} />
        </linearGradient>
      </defs>
      <circle cx="80" cy="80" r="74" fill="none" stroke="var(--color-gold-soft)" strokeWidth="0.6" strokeDasharray="1 4" />
      {crystal.shape === "point" && (
        <g {...common}>
          <path d="M80 18 L110 52 L104 140 L56 140 L50 52 Z" fill={`url(#${id})`} />
          <path d="M80 18 L80 140 M50 52 L80 62 L110 52 M65 140 L80 62 L95 140" fill="none" opacity="0.5" />
        </g>
      )}
      {crystal.shape === "tumble" && (
        <g {...common}>
          <path d="M40 92 C34 60 62 34 92 38 C122 42 132 70 124 96 C116 124 84 134 62 124 C48 118 42 106 40 92 Z" fill={`url(#${id})`} />
          <path d="M60 60 C70 50 86 48 98 52" fill="none" stroke="var(--color-page)" strokeWidth="3" opacity="0.6" strokeLinecap="round" />
          <path d="M52 100 C70 108 96 106 114 92" fill="none" opacity="0.35" />
        </g>
      )}
      {crystal.shape === "cluster" && (
        <g {...common}>
          <path d="M30 136 L44 74 L58 136 Z" fill={`url(#${id})`} />
          <path d="M112 136 L124 82 L134 136 Z" fill={`url(#${id})`} />
          <path d="M54 136 L66 52 L80 24 L94 52 L106 136 Z" fill={`url(#${id})`} />
          <path d="M66 52 L80 60 L94 52 M80 60 L80 136" fill="none" opacity="0.5" />
          <path d="M22 140 L140 140" />
        </g>
      )}
      {crystal.shape === "wand" && (
        <g {...common} transform="rotate(-30 80 80)">
          <path d="M68 20 L92 20 L94 140 L66 140 Z" fill={`url(#${id})`} />
          <path d="M74 20 L74 140 M86 20 L86 140" fill="none" opacity="0.4" />
        </g>
      )}
      {crystal.shape === "cube" && (
        <g {...common}>
          <path d="M80 30 L126 54 L80 78 L34 54 Z" fill={light} />
          <path d="M34 54 L80 78 L80 132 L34 108 Z" fill={`url(#${id})`} />
          <path d="M126 54 L80 78 L80 132 L126 108 Z" fill={dark} />
        </g>
      )}
    </svg>
  );
}
