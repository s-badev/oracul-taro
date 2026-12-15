import { useEffect, useRef, useState, type FormEvent } from "react";
import type { Fold, FoldOption, HouseSystem } from "@/lib/astro";
import { exactPlace, loadPlaces } from "@/lib/astro-places";
import {
  chartFor,
  formatZone,
  readDate,
  readTime,
  typedDate,
  typedTime,
  writeDate,
  type AppliedChart,
} from "@/lib/astro-view";
import type { ChartError } from "@/lib/astro";
import { CityField, type CityValue } from "./CityField";

type Field = "date" | "time" | "city";
interface Problem {
  field: Field;
  message: string;
  options?: [FoldOption, FoldOption];
}

function describe(error: ChartError, timeKnown: boolean): Problem {
  switch (error.code) {
    case "invalid_date":
      return {
        field: "date",
        message: "Такава дата няма в календара. Провери деня, месеца и годината.",
      };
    case "nonexistent_time":
      return timeKnown
        ? {
            field: "time",
            message:
              "Този час не съществува на тази дата: тогава часовникът е бил преместен напред. Провери часа.",
          }
        : { field: "date", message: "Тази дата е пропусната в календара на мястото на раждане." };
    case "ambiguous_time":
      return {
        field: "time",
        message:
          "Този час се е случил два пъти, защото часовникът е бил върнат назад. Кой от двата е твоят?",
        options: error.options,
      };
    case "invalid_input":
      return { field: "city", message: "Картата не може да се изчисли за това място." };
  }
}

/** What the two house systems do, under the form. */
const HousesHelp = () => (
  <div id="astro-houses-help" className="astro-houses-help">
    <p>
      <b>Домовете</b> са 12-те области от живота в картата: личност, пари, дом, партньорства,
      кариера и т.н. Двете системи ги делят по различен начин.
    </p>
    <p>
      <b>Placidus:</b> къщите са с различна големина и се смятат от точния час. Най-често
      използваната система, затова е избрана по подразбиране.
    </p>
    <p>
      <b>Цели знаци:</b> къщите са равни, по един знак всяка. Зависи по-малко от точната минута,
      затова е по-подходяща, ако часът ти е приблизителен.
    </p>
    <p>
      Знаците на планетите и аспектите не се променят. Променя се само в коя къща попада всяка
      планета.
    </p>
  </div>
);

export function BirthForm({
  applied,
  onApply,
}: {
  /** The chart on the page, or null before the first one. */
  applied: AppliedChart | null;
  onApply: (next: AppliedChart, scroll: boolean) => void;
}) {
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [city, setCity] = useState<CityValue>({ text: "", place: null });
  const [houseSystem, setHouseSystem] = useState<HouseSystem>("placidus");
  const [unknown, setUnknown] = useState(false);
  const [housesHelp, setHousesHelp] = useState(false);
  const [problem, setProblem] = useState<Problem | null>(null);
  const form = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (problem) form.current?.querySelector<HTMLInputElement>(`#astro-${problem.field}`)?.focus();
  }, [problem]);

  const calculate = async (
    { withoutTime = unknown, fold }: { withoutTime?: boolean; fold?: Fold } = {},
    scroll = true,
  ) => {
    setProblem(null);
    const isoDate = readDate(date);
    if (!isoDate)
      return setProblem({
        field: "date",
        message: "Напиши датата като ДД.ММ.ГГГГ, например 15.03.1990.",
      });
    const isoTime = withoutTime ? null : readTime(time);
    if (!withoutTime && !isoTime)
      return setProblem({
        field: "time",
        message: "Напиши часа като ЧЧ:ММ, например 14:30, или отбележи, че не го знаеш.",
      });
    let place = city.place;
    if (!place && city.text.trim())
      place = await loadPlaces().then(
        (entries) => exactPlace(entries, city.text),
        () => null,
      );
    if (!place) return setProblem({ field: "city", message: "Избери град или село от списъка." });

    const { input, result } = chartFor(place, { date: isoDate, time: isoTime, houseSystem, fold });
    if (!result.ok) return setProblem(describe(result.error, !withoutTime));
    setDate(writeDate(isoDate));
    if (isoTime) setTime(isoTime);
    setCity({ text: place.name, place });
    onApply({ input, place, chart: result.chart }, scroll);
  };

  const toggleUnknown = (next: boolean) => {
    setUnknown(next);
    // Redraw at once, unless there is nothing to redraw yet, the hour is still to be typed or the
    // form holds other edits that are waiting for the button.
    const untouched =
      applied !== null &&
      (next || readTime(time) !== null) &&
      readDate(date) === applied.input.date &&
      city.place?.lat === applied.place.lat &&
      city.place?.lon === applied.place.lon &&
      houseSystem === applied.input.houseSystem;
    if (untouched) void calculate({ withoutTime: next }, false);
    else setProblem(null);
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    void calculate();
  };
  const help = (field: Field) => (problem?.field === field ? "astro-problem" : undefined);

  // The inputs carry no name, so birth data cannot end up in the address even without scripts.
  return (
    <>
      <form ref={form} className="astro-form" onSubmit={submit} noValidate autoComplete="off">
        <div className="astro-field">
          <label className="astro-u" htmlFor="astro-date">
            Дата на раждане
          </label>
          <input
            id="astro-date"
            inputMode="numeric"
            placeholder="ДД.ММ.ГГГГ"
            value={date}
            onChange={(event) => setDate(typedDate(date, event.target.value))}
            aria-invalid={problem?.field === "date"}
            aria-describedby={help("date")}
          />
        </div>
        <div className="astro-field">
          <label className="astro-u" htmlFor="astro-time">
            Час
          </label>
          <input
            id="astro-time"
            inputMode="numeric"
            placeholder="ЧЧ:ММ"
            value={unknown ? "неизвестен" : time}
            readOnly={unknown}
            onChange={(event) => setTime(typedTime(time, event.target.value))}
            aria-invalid={problem?.field === "time"}
            aria-describedby={help("time")}
          />
        </div>
        <CityField
          value={city}
          onChange={setCity}
          invalid={problem?.field === "city"}
          describedBy={help("city")}
        />
        <div className="astro-field">
          <div className="astro-field-head">
            <label className="astro-u" htmlFor="astro-houses">
              Домове
            </label>
            <button
              type="button"
              className="astro-what"
              aria-expanded={housesHelp}
              aria-controls="astro-houses-help"
              onClick={() => setHousesHelp((open) => !open)}
            >
              Какво е това?
            </button>
          </div>
          <select
            id="astro-houses"
            value={houseSystem}
            onChange={(event) => setHouseSystem(event.target.value as HouseSystem)}
          >
            <option value="placidus">Placidus</option>
            <option value="whole_sign">Цели знаци</option>
          </select>
        </div>
        <button className="astro-go" type="submit">
          Изчисли картата
        </button>
      </form>
      {housesHelp && <HousesHelp />}
      {problem && (
        <div id="astro-problem" className="astro-error" role="alert">
          <p>{problem.message}</p>
          {problem.options && (
            <div className="astro-actions">
              {problem.options.map((option) => (
                <button
                  key={option.fold}
                  type="button"
                  className="astro-button-line"
                  onClick={() => void calculate({ fold: option.fold })}
                >
                  {option.fold === "earlier" ? "Първият" : "Вторият"} ({formatZone(option)})
                </button>
              ))}
            </div>
          )}
        </div>
      )}
      <label className="astro-option astro-u">
        <input
          type="checkbox"
          checked={unknown}
          onChange={(event) => toggleUnknown(event.target.checked)}
        />
        Не знам часа на раждане
      </label>
    </>
  );
}
