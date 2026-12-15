import { useRef, useState } from "react";
import { ASTRO_ADDRESS, ASTRO_URL, CHROME_INTENT, useInAppBrowser } from "@/lib/in-app";

/** Asks to leave the browser of another app before anything is typed. */
export function InAppNotice() {
  const inApp = useInAppBrowser();
  const address = useRef<HTMLElement>(null);
  const [copied, setCopied] = useState(false);
  if (!inApp) return null;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(ASTRO_URL);
      setCopied(true);
    } catch {
      // Some of these browsers refuse the clipboard; the address is then left selected.
      window.getSelection()?.selectAllChildren(address.current!);
      setCopied(document.execCommand?.("copy") ?? false);
    }
  };

  return (
    <aside className="astro-wrap" aria-labelledby="astro-in-app">
      <div className="astro-in-app">
        <h2 id="astro-in-app">Отворено вътре в друго приложение</h2>
        <p>
          Оттук PDF и картинките не могат да се изтеглят. Отвори страницата в Chrome или Safari,
          преди да въведеш данните си: те не се пренасят.
        </p>
        <p>
          <code ref={address}>{ASTRO_URL}</code>
        </p>
        <div className="astro-actions">
          <button type="button" className="astro-button" onClick={copy}>
            <span aria-live="polite">{copied ? "Линкът е копиран" : "Копирай линка"}</span>
          </button>
          {/Android/i.test(navigator.userAgent) && (
            <a className="astro-button-line" href={CHROME_INTENT}>
              Отвори в Chrome
            </a>
          )}
        </div>
      </div>
    </aside>
  );
}

/** Stands where a download button would do nothing. */
export const NoDownload = () => (
  <p className="astro-no-download">
    Изтеглянето не работи вътре в това приложение. Отвори {ASTRO_ADDRESS} в Chrome или Safari.
  </p>
);
