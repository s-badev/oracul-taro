import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { Chart } from "@/lib/astro";
import { useInAppBrowser } from "@/lib/in-app";
import { useInkTheme } from "@/lib/theme";
import { NoDownload } from "./InApp";
import { Shapes } from "./ShapeSvg";
import { renderShareImage } from "./share-image";
import { SHARE_SIZE, shareShapes, type Shape } from "./shapes";

function download(file: File) {
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = file.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

const canShare = (file: File) =>
  typeof navigator.share === "function" && !!navigator.canShare?.({ files: [file] });

/** A picture with its „Сподели“ and „Изтегли“. Keep `shapes` memoised: a new list draws it anew. */
export function SharePicture({
  shapes,
  fileName,
  label,
  save,
  children,
}: {
  shapes: Shape[];
  fileName: string;
  label: string;
  save: string;
  children: ReactNode;
}) {
  const root = useRef<HTMLDivElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const ink = useInkTheme();
  const inApp = useInAppBrowser();

  // Sharing is only allowed right after a tap, so the picture has to be ready before it. It keeps
  // the colours it was drawn with, so another theme needs another picture.
  useEffect(() => {
    let current = true;
    setFile(null);
    setFailed(false);
    renderShareImage(shapes, fileName, root.current!).then(
      (ready) => current && setFile(ready),
      () => current && setFailed(true),
    );
    return () => {
      current = false;
    };
  }, [shapes, fileName, attempt, ink]);

  const share = async () => {
    if (!file) return;
    try {
      await navigator.share({ files: [file] });
    } catch (error) {
      // Closing the share sheet is a choice, not a failure.
      const closed = error instanceof DOMException && error.name === "AbortError";
      if (!closed && !inApp) download(file);
    }
  };
  const shareable = file !== null && canShare(file);

  return (
    <div className="astro-share" ref={root}>
      <svg
        viewBox={`0 0 ${SHARE_SIZE.width} ${SHARE_SIZE.height}`}
        role="img"
        aria-label={label}
        className="astro-share-picture"
      >
        <Shapes shapes={shapes} />
      </svg>
      <div>
        <p>{children}</p>
        {failed ? (
          <div role="alert" className="astro-error">
            <p>Картинката не се получи, защото шрифтовете не се заредиха.</p>
            <div className="astro-actions">
              <button
                type="button"
                className="astro-button-line"
                onClick={() => setAttempt((n) => n + 1)}
              >
                Опитай пак
              </button>
            </div>
          </div>
        ) : (
          <>
            {(shareable || !inApp) && (
              <div className="astro-actions">
                {shareable && (
                  <button type="button" className="astro-button" onClick={share}>
                    Сподели
                  </button>
                )}
                {!inApp && (
                  <button
                    type="button"
                    className={shareable ? "astro-button-line" : "astro-button"}
                    disabled={!file}
                    onClick={() => file && download(file)}
                  >
                    {save}
                  </button>
                )}
              </div>
            )}
            {inApp && <NoDownload />}
          </>
        )}
      </div>
    </div>
  );
}

export function ShareCard({ chart }: { chart: Chart }) {
  const shapes = useMemo(() => shareShapes(chart), [chart]);
  const owners = chart.asc ? "Слънцето, Луната и Асцендента" : "Слънцето и Луната";
  return (
    <SharePicture
      shapes={shapes}
      fileName="oracul-moeto-nebe.png"
      label={`Картинка за споделяне със знаците на ${owners}`}
      save="Изтегли картинката"
    >
      Носи само знаците на {owners} с техните символи. Датата, часът и мястото на раждане не се
      показват.
    </SharePicture>
  );
}
