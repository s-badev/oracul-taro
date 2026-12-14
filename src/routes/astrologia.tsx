import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Atlas } from "@/components/astro/Atlas";
import { BirthForm } from "@/components/astro/BirthForm";
import { Elements } from "@/components/astro/Elements";
import { Moon } from "@/components/astro/Moon";
import { Planets } from "@/components/astro/Planets";
import { ShareCard } from "@/components/astro/ShareCard";
import { Sky } from "@/components/astro/Sky";
import { Wheel } from "@/components/astro/Wheel";
import {
  Arcana,
  Plate,
  PointNote,
  Summary,
  Tables,
  Themes,
  Today,
} from "@/components/astro/sections";
import type { PickId } from "@/lib/astro-reading";
import { useStars } from "@/lib/astro-stars";
import { exampleChart, isExampleChart, type AppliedChart } from "@/lib/astro-view";
import { meta } from "@/lib/site";

export const Route = createFileRoute("/astrologia")({
  head: () => ({
    meta: meta(
      "Астрология · Оракул",
      "Натална карта по дата, час и място на раждане: знаци, домове и аспекти, изчислени в браузъра ти.",
    ),
  }),
  component: Astrology,
});

function scrollTo(id: string, block: ScrollLogicalPosition) {
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.getElementById(id)?.scrollIntoView({ behavior: still ? "auto" : "smooth", block });
}

function Astrology() {
  const [applied, setApplied] = useState<AppliedChart>(exampleChart);
  const [selected, setSelected] = useState<PickId>("Moon");
  const { chart, input, place } = applied;
  // The ascendant leaves the wheel together with the birth time.
  const shown = selected === "ASC" && !chart.asc ? "Moon" : selected;
  const example = isExampleChart(input, place);
  const sky = useStars(chart.timeKnown);

  return (
    <div className="astro-page">
      <section className="astro-wrap astro-intro">
        <h1>Небето в часа на твоето раждане</h1>
        <p className="astro-lead">
          Позициите се изчисляват от датата, часа и мястото. Прочитът започва от Слънцето, Луната и
          Асцендента.
        </p>
        <BirthForm
          applied={applied}
          onApply={(next, scroll) => {
            setApplied(next);
            if (scroll) scrollTo("astro-result", "start");
          }}
        />
        {example && (
          <p className="astro-u astro-example">
            Това е примерна карта: 15.03.1990, {chart.timeKnown ? "14:30" : "без час"}, София.
            Въведи своите данни, за да видиш твоята.
          </p>
        )}
      </section>

      <Summary applied={applied} example={example} />

      <Plate title="Картата на небето" kicker="Лист II · докосни планета">
        <div className="astro-sky">
          <div>
            <Wheel chart={chart} selected={shown} onSelect={setSelected} />
            <div className="astro-legend astro-u">
              <span>
                <i />
                хармоничен аспект
              </span>
              <span>
                <i className="astro-hard" />
                напрегнат аспект
              </span>
            </div>
          </div>
          <PointNote chart={chart} example={example} selected={shown} />
        </div>
      </Plate>

      <Sky applied={applied} sky={sky} />
      <Moon applied={applied} />
      <Planets applied={applied} />
      <Elements chart={chart} />

      <Themes
        chart={chart}
        example={example}
        onSelect={(id) => {
          setSelected(id);
          scrollTo("astro-wheel", "center");
        }}
      />
      <Tables chart={chart} />
      <Today chart={chart} />
      <Arcana chart={chart} />

      <Plate title="Картинка за споделяне" kicker="1080 × 1350">
        <ShareCard chart={chart} />
      </Plate>
      <Atlas applied={applied} example={example} sky={sky} />

      <div className="astro-disclaimer">
        <p className="astro-wrap astro-u">
          Астрологията е повод за самонаблюдение, не прогноза. Не замества лекар, психолог, юрист
          или финансов съветник.
        </p>
        <p className="astro-wrap astro-u">
          Рождените данни остават в браузъра ти. Градове, села и координати:{" "}
          <a href="https://www.geonames.org/" target="_blank" rel="noreferrer">
            GeoNames
          </a>
          ,{" "}
          <a
            href="https://creativecommons.org/licenses/by/4.0/deed.bg"
            target="_blank"
            rel="noreferrer"
          >
            CC BY 4.0
          </a>
          , обработени за този сайт.
        </p>
      </div>
    </div>
  );
}
