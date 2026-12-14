export interface Place {
  name: string;
  region: string;
  lat: number;
  lon: number;
  /** IANA zone name. */
  timeZone: string;
}

type Row = [string, string, number, number, number, number, ...string[]];
interface PlaceFile {
  regions: string[];
  zones: string[];
  places: Row[];
}

interface Entry {
  place: Place;
  keys: string[];
}

/** Folds case, accents and punctuation, so „Велико-Търново“ and „велико търново“ are one key. */
const key = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[\s.'’-]+/g, " ")
    .trim();

/**
 * What the visitor is looking for, without the „с.“, „село“, „гр.“ or „град“ often written before
 * it. Only a separate word is dropped: „Градец“ stays whole.
 */
const queryKey = (text: string) => key(text).replace(/^(?:с|село|гр|град) (?=.)/, "");

export function readPlaces(file: PlaceFile): Entry[] {
  return file.places.map(([name, latin, region, lat, lon, zone, ...aliases]) => ({
    place: { name, region: file.regions[region]!, lat, lon, timeZone: file.zones[zone]! },
    keys: [name, latin, ...aliases].filter(Boolean).map(key),
  }));
}

const files = new Map<string, Promise<Entry[]>>();
function load(name: "bg" | "world") {
  let file = files.get(name);
  if (!file) {
    file = fetch(`/geo/${name}.json`).then(async (response) => {
      if (!response.ok) throw new Error(`Place list ${name}: ${response.status}`);
      return readPlaces((await response.json()) as PlaceFile);
    });
    // A failed download must not stick, or the field could never recover.
    file.catch(() => files.delete(name));
    files.set(name, file);
  }
  return file;
}

/** Bulgarian places first, so that they win ties; within a list the larger place comes first. */
export const loadPlaces = async () => (await Promise.all([load("bg"), load("world")])).flat();

export function searchPlaces(entries: Entry[], query: string, limit = 10): Place[] {
  const wanted = queryKey(query);
  if (!wanted) return [];
  const tiers: Place[][] = [[], [], []];
  for (const { place, keys } of entries) {
    const tier = keys.includes(wanted)
      ? 0
      : keys.some((k) => k.startsWith(wanted))
        ? 1
        : keys.some((k) => k.includes(` ${wanted}`))
          ? 2
          : -1;
    if (tier >= 0) tiers[tier]!.push(place);
  }
  return tiers.flat().slice(0, limit);
}

/** The place meant by text typed without picking from the list, if only one can be meant. */
export function exactPlace(entries: Entry[], query: string): Place | null {
  const wanted = queryKey(query);
  const found = entries.filter(({ keys }) => keys.includes(wanted));
  return found.length === 1 ? found[0]!.place : null;
}

export type { Entry as PlaceEntry };
