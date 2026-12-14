import { useSyncExternalStore } from "react";

/** Preserve the existing storage values; new visitors start in ink. */
export function isInkTheme(saved: string | null) {
  return saved !== "light";
}

function watchTheme(changed: () => void) {
  const observer = new MutationObserver(changed);
  observer.observe(document.documentElement, { attributeFilter: ["class"] });
  return () => observer.disconnect();
}

/** The theme the page is drawn in now, for what CSS cannot repaint, such as a finished PNG. */
export const useInkTheme = () =>
  useSyncExternalStore(
    watchTheme,
    () => document.documentElement.classList.contains("dark"),
    () => true,
  );
