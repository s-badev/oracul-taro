import { useMemo } from "react";
import { PLANET_GLYPHS, SIGN_GLYPHS } from "@/data/astro-glyphs";
import { balanceOf, type Balance, type Chart } from "@/lib/astro";
import { ELEMENT_NAMES, POINT_NAMES, SIGN_NAMES } from "@/lib/astro-view";
import { GlyphIcon } from "./ShapeSvg";
import { balanceText, skippedText } from "./drawings";
import { Plate } from "./sections";

const QUALITIES = ["Кардинални", "Фиксирани", "Мутабилни"];
const SHORT = ["Кард.", "Фикс.", "Мут."];

function Total({ count }: { count: number }) {
  return (
    <div className="astro-total">
      {count}
      <span aria-hidden="true">
        {Array.from({ length: count }, (_, i) => (
          <i key={i} />
        ))}
      </span>
    </div>
  );
}

export function ElementsGrid({ balance }: { balance: Balance }) {
  return (
    <div className="astro-grid">
      <div />
      {QUALITIES.map((name, i) => (
        <div className="astro-grid-head" key={name}>
          <span className="astro-full">{name}</span>
          <abbr className="astro-short" title={name}>
            {SHORT[i]}
          </abbr>
        </div>
      ))}
      <div className="astro-grid-head">Общо</div>
      {ELEMENT_NAMES.map((name, element) => [
        <div className="astro-grid-head" key={name}>
          {name}
        </div>,
        ...QUALITIES.map((quality, i) => {
          const sign = Array.from({ length: 12 }, (_, s) => s).find(
            (s) => s % 4 === element && s % 3 === i,
          )!;
          return (
            <div className="astro-cell" key={quality}>
              <p>
                <GlyphIcon glyph={SIGN_GLYPHS[sign]!} tone="muted" />
                <span>{SIGN_NAMES[sign]}</span>
              </p>
              <div>
                {balance.signs[sign]!.map((id) => (
                  <span key={id} role="img" aria-label={POINT_NAMES[id]} title={POINT_NAMES[id]}>
                    <GlyphIcon glyph={PLANET_GLYPHS[id]} tone="azure" />
                  </span>
                ))}
              </div>
            </div>
          );
        }),
        <Total key={`${name} общо`} count={balance.elements[element]!} />,
      ])}
      <div className="astro-grid-head">Общо</div>
      {balance.qualities.map((count, i) => (
        <Total key={i} count={count} />
      ))}
      <div />
    </div>
  );
}

export function Elements({ chart }: { chart: Chart }) {
  const balance = useMemo(() => balanceOf(chart), [chart]);
  const skipped = skippedText(chart, balance);
  return (
    <Plate title="Стихии и качества" kicker="Десетте тела, без възела и асцендента">
      <ElementsGrid balance={balance} />
      <p className="astro-cap">{balanceText(balance)}</p>
      {skipped && <p className="astro-u astro-cap">{skipped}</p>}
    </Plate>
  );
}
