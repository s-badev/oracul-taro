/** Preserve the existing storage values; new visitors start in ink. */
export function isInkTheme(saved: string | null) {
  return saved !== "light";
}