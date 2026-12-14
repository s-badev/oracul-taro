import { useId, useRef, useState } from "react";
import { loadPlaces, searchPlaces, type Place, type PlaceEntry } from "@/lib/astro-places";

export interface CityValue {
  text: string;
  /** null while the text has not been matched to a place. */
  place: Place | null;
}

export function CityField({
  value,
  onChange,
  invalid,
  describedBy,
}: {
  value: CityValue;
  onChange: (value: CityValue) => void;
  invalid: boolean;
  describedBy: string | undefined;
}) {
  const id = useId();
  const [entries, setEntries] = useState<PlaceEntry[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const list = useRef<HTMLUListElement>(null);

  const load = () => {
    if (entries) return;
    setFailed(false);
    loadPlaces().then(setEntries, () => setFailed(true));
  };

  const results = open && !value.place && entries ? searchPlaces(entries, value.text) : [];
  const showing = open && !value.place && value.text.trim() !== "";
  const message = failed
    ? "Списъкът с градове и села не се зареди. Провери връзката и опитай пак."
    : !entries
      ? "Зареждам градовете и селата…"
      : results.length === 0
        ? "Няма такова място в списъка. Избери най-близкия град или село."
        : null;

  const choose = (place: Place) => {
    onChange({ text: place.name, place });
    setOpen(false);
  };
  const move = (step: number) => {
    const next = (active + step + results.length) % results.length;
    setActive(next);
    list.current?.children[next]?.scrollIntoView?.({ block: "nearest" });
  };

  return (
    <div className="astro-field astro-city">
      <label className="astro-u" htmlFor="astro-city">
        Град или село
      </label>
      <input
        id="astro-city"
        role="combobox"
        autoComplete="off"
        spellCheck={false}
        aria-autocomplete="list"
        aria-expanded={showing}
        aria-controls={id}
        aria-activedescendant={results[active] ? `${id}-${active}` : undefined}
        aria-invalid={invalid}
        aria-describedby={describedBy}
        value={value.text}
        onFocus={(event) => {
          load();
          event.currentTarget.select();
        }}
        onBlur={() => setOpen(false)}
        onChange={(event) => {
          load();
          onChange({ text: event.target.value, place: null });
          setActive(0);
          setOpen(true);
        }}
        onKeyDown={(event) => {
          if (event.key === "Escape") setOpen(false);
          if (event.key === "ArrowDown" && !showing) setOpen(true);
          if (results.length === 0) return;
          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            move(event.key === "ArrowDown" ? 1 : -1);
          }
          if (event.key === "Enter") {
            event.preventDefault();
            choose(results[active]!);
          }
        }}
      />
      {showing && (
        <div className="astro-places" onPointerDown={(event) => event.preventDefault()}>
          <ul id={id} role="listbox" aria-label="Градове и села" ref={list}>
            {results.map((place, i) => (
              <li
                key={`${place.lat} ${place.lon}`}
                id={`${id}-${i}`}
                role="option"
                aria-selected={i === active}
                onClick={() => choose(place)}
              >
                <span>{place.name}</span>
                <span className="astro-u">{place.region}</span>
              </li>
            ))}
          </ul>
          {message && (
            <p role="status" className="astro-u">
              {message}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
