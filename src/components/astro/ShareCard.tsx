import { useEffect, useMemo, useRef, useState } from "react";
import type { Chart } from "@/lib/astro";
import { ShapeSvg } from "./ShapeSvg";
import { renderShareImage } from "./share-image";
import { SHARE_SIZE, shareShapes } from "./shapes";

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

export function ShareCard({ chart }: { chart: Chart }) {
  const root = useRef<HTMLDivElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const shapes = useMemo(() => shareShapes(chart), [chart]);

  // Sharing is only allowed right after a tap, so the picture has to be ready before it.
  useEffect(() => {
    let current = true;
    setFile(null);
    setFailed(false);
    renderShareImage(chart, root.current!).then(
      (ready) => current && setFile(ready),
      () => current && setFailed(true),
    );
    return () => {
      current = false;
    };
  }, [chart, attempt]);

  const share = async () => {
    if (!file) return;
    try {
      await navigator.share({ files: [file] });
    } catch (error) {
      // Closing the share sheet is a choice, not a failure.
      if (!(error instanceof DOMException && error.name === "AbortError")) download(file);
    }
  };
  const owners = chart.asc ? "Слънцето, Луната и Асцендента" : "Слънцето и Луната";
  const shareable = file !== null && canShare(file);

  return (
    <div className="astro-share" ref={root}>
      <svg
        viewBox={`0 0 ${SHARE_SIZE.width} ${SHARE_SIZE.height}`}
        role="img"
        aria-label={`Картинка за споделяне със знаците на ${owners}`}
        className="astro-share-picture"
      >
        {shapes.map((shape, i) => (
          <ShapeSvg key={i} shape={shape} />
        ))}
      </svg>
      <div>
        <p>
          Носи само знаците на {owners} с техните символи. Датата, часът и градът не се показват.
        </p>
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
          <div className="astro-actions">
            {shareable && (
              <button type="button" className="astro-button" onClick={share}>
                Сподели
              </button>
            )}
            <button
              type="button"
              className={shareable ? "astro-button-line" : "astro-button"}
              disabled={!file}
              onClick={() => file && download(file)}
            >
              Изтегли картинката
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
