import { useCallback, useEffect, useState } from "react";

/** J2000 degrees: [right ascension, declination, magnitude], lines as flat pairs, name places. */
export interface StarMap {
  stars: [number, number, number][];
  lines: number[][];
  names: Record<string, [number, number]>;
}

let file: Promise<StarMap> | null = null;
function loadStars() {
  if (!file) {
    file = fetch("/sky/stars.json").then(async (response) => {
      if (!response.ok) throw new Error(`Star map: ${response.status}`);
      return (await response.json()) as StarMap;
    });
    // A failed download must not stick, or the sky could never recover.
    file.catch(() => (file = null));
  }
  return file;
}

/** The star map; it is fetched only once it is `wanted`. */
export function useStars(wanted: boolean) {
  const [stars, setStars] = useState<StarMap | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!wanted) return;
    let current = true;
    setFailed(false);
    loadStars().then(
      (map) => current && setStars(map),
      () => current && setFailed(true),
    );
    return () => {
      current = false;
    };
  }, [wanted, attempt]);
  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  return { stars, failed, retry };
}
