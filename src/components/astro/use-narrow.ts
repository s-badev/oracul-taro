import { useSyncExternalStore } from "react";

const NARROW = "(max-width: 599px)";
const subscribe = (notify: () => void) => {
  const query = window.matchMedia(NARROW);
  query.addEventListener("change", notify);
  return () => query.removeEventListener("change", notify);
};

/** On a phone the drawings shrink, so their symbols and letters have to be drawn larger. */
export const useNarrow = () =>
  useSyncExternalStore(
    subscribe,
    () => window.matchMedia(NARROW).matches,
    () => false,
  );
