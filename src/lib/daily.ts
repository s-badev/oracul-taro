import { useEffect, useState } from "react";
import { TAROT } from "@/data/tarot";
import { CRYSTALS } from "@/data/crystals";
import { AFFIRMATIONS } from "@/data/misc";

export function dateKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function hash(str: string) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Same for everyone on a given calendar day. */
export function dailyPicks(d: Date) {
  const k = dateKey(d);
  return {
    card: TAROT[hash(k + ":card") % TAROT.length]!,
    crystal: CRYSTALS[hash(k + ":stone") % CRYSTALS.length]!,
    affirmation: AFFIRMATIONS[hash(k + ":aff") % AFFIRMATIONS.length]!,
  };
}

export function formatDateBg(d: Date) {
  const date = new Intl.DateTimeFormat("bg-BG", { day: "numeric", month: "long", year: "numeric" }).format(d).replace(/\s*г\.?$/, "");
  const wd = new Intl.DateTimeFormat("bg-BG", { weekday: "long" }).format(d);
  return `${date} · ${wd}`;
}

/** Client-only current date; re-renders after midnight. */
export function useToday() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const id = setInterval(() => {
      setNow((prev) => {
        const n = new Date();
        return prev && dateKey(prev) === dateKey(n) ? prev : n;
      });
    }, 30000);
    return () => clearInterval(id);
  }, []);
  return now;
}
