import {
  useDeferredValue,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import type { useStars } from "@/lib/astro-stars";
import type { AppliedChart } from "@/lib/astro-view";
import { useInAppBrowser } from "@/lib/in-app";
import { NoDownload } from "./InApp";
import { Sheets } from "./Sheets";
import { Plate } from "./sections";

/** Width of an A4 page in CSS pixels. */
const PAGE_WIDTH = 794;

/** Keeps the pages shrunk to the size of their previews. */
function usePreviewScale(ready: boolean) {
  const previews = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const element = previews.current;
    if (!ready || !element) return;
    const measure = () =>
      element.style.setProperty(
        "--sheet-scale",
        String(element.firstElementChild!.clientWidth / PAGE_WIDTH),
      );
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [ready]);
  return previews;
}

/** A picture that has neither arrived nor failed by then will not hold the printing back. */
const PICTURES_WAIT = 5000;

/**
 * Whether the pictures in the printed pages have loaded or failed. The button waits for them, since
 * a phone lets a page print only in the tap itself, not after a pause.
 */
function usePicturesSettled(pages: AppliedChart | null) {
  const print = useRef<HTMLDivElement>(null);
  const [settled, setSettled] = useState<AppliedChart | null>(null);
  useEffect(() => {
    if (!pages) return;
    const waiting = new Set([...print.current!.querySelectorAll("img")].filter((i) => !i.complete));
    const finish = () => setSettled(pages);
    if (waiting.size === 0) return finish();
    const listening = new AbortController();
    for (const picture of waiting)
      for (const event of ["load", "error"])
        picture.addEventListener(
          event,
          () => {
            waiting.delete(picture);
            if (waiting.size === 0) finish();
          },
          { signal: listening.signal },
        );
    const timer = setTimeout(finish, PICTURES_WAIT);
    return () => {
      listening.abort();
      clearTimeout(timer);
    };
  }, [pages]);
  return { print, settled: pages !== null && settled === pages };
}

const preview = (page: ReactNode, name: string, number: number) => (
  <div className="astro-preview astro-light" role="img" aria-label={`Страница ${number}: ${name}`}>
    <div aria-hidden="true">{page}</div>
  </div>
);

/**
 * The whole chart as A4 pages. They are drawn twice: small, as a preview, and full size in a layer
 * outside the page that only the printer sees. Saving the file is left to the browser, so the birth
 * data never leaves it.
 */
export function Atlas({
  applied,
  sky,
}: {
  applied: AppliedChart;
  sky: ReturnType<typeof useStars>;
}) {
  // Two copies of all pages are the heaviest part of the page, so they follow behind the rest.
  const shown = useDeferredValue<AppliedChart | null>(applied, null);
  const { stars, failed, retry } = sky;
  const previews = usePreviewScale(shown !== null);
  const { print, settled } = usePicturesSettled(shown);
  const inApp = useInAppBrowser();
  const count = applied.chart.timeKnown ? 6 : 5;
  const ready = shown === applied && settled && (stars !== null || !applied.chart.timeKnown);
  return (
    <Plate title="Целият хороскоп" kicker={`PDF · A4 · ${count} страници`}>
      <p>
        Колелото, прочитът, {applied.chart.timeKnown && "небето, "}Луната, планетите и таблиците в
        един атлас. Файлът съдържа твоите{" "}
        {applied.chart.timeKnown ? "дата, час и място на раждане" : "дата и място на раждане"},
        затова е само за теб.
      </p>
      {inApp ? (
        <NoDownload />
      ) : (
        <>
          <div className="astro-actions">
            <button
              type="button"
              className="astro-button"
              disabled={!ready}
              onClick={() => window.print()}
            >
              Изтегли целия хороскоп (PDF)
            </button>
          </div>
          <p className="astro-u astro-remark">
            Отваря се прозорецът за печат. Избери „Запази като PDF“.
          </p>
        </>
      )}
      {failed && applied.chart.timeKnown && (
        <div role="alert" className="astro-error">
          <p>Звездите не се заредиха, а без тях страницата с небето е непълна.</p>
          <div className="astro-actions">
            <button type="button" className="astro-button-line" onClick={retry}>
              Опитай пак
            </button>
          </div>
        </div>
      )}
      {shown && (
        <div className="astro-previews" ref={previews}>
          <Sheets applied={shown} stars={stars} wrap={preview} />
        </div>
      )}
      {shown &&
        createPortal(
          <div className="astro-print astro-light" aria-hidden="true" ref={print}>
            {/* Only while this page is open; the others print with the usual margins. */}
            <style>{"@page { size: A4; margin: 0; }"}</style>
            <Sheets applied={shown} stars={stars} />
          </div>,
          document.body,
        )}
    </Plate>
  );
}
