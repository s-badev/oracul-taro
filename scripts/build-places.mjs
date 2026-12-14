/**
 * Builds the place lists for /astrologia from GeoNames dumps (CC BY 4.0).
 *
 * Download BG.zip, cities15000.zip, alternateNamesV2.zip, countryInfo.txt and admin1CodesASCII.txt
 * from https://download.geonames.org/export/dump/, unzip them into one folder, then run:
 *
 *   node scripts/build-places.mjs <folder> <date of the dump, YYYY-MM-DD>
 *
 * Output: public/geo/bg.json and public/geo/world.json. Places are sorted by population, so the
 * order itself is the ranking.
 */
import { createReadStream, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { createInterface } from "node:readline";

const [dir, date] = process.argv.slice(2);
if (!dir || !/^\d{4}-\d\d-\d\d$/.test(date ?? ""))
  throw new Error("Usage: node scripts/build-places.mjs <folder> <YYYY-MM-DD>");

const rows = (file) =>
  readFileSync(join(dir, file), "utf8")
    .split("\n")
    .filter((line) => line && !line.startsWith("#"))
    .map((line) => line.replace(/\r$/, "").split("\t"));

const place = (row) => ({
  id: row[0],
  name: row[1],
  ascii: row[2],
  alternates: row[3].split(","),
  lat: Number(row[4]),
  lon: Number(row[5]),
  kind: row[7],
  featureClass: row[6],
  country: row[8],
  admin1: row[10],
  admin2: row[11],
  population: Number(row[14]),
  zone: row[17],
});

const CYRILLIC = /^[А-ЪЬЮЯа-ъьюя][А-ЪЬЮЯа-ъьюя .'’()-]*$/;
const GONE = new Set(["PPLQ", "PPLH", "PPLW"]);

/** Bulgarian places whose GeoNames record has no usable Cyrillic name. */
const CYRILLIC_BY_ID = {
  727261: "Шивачево",
  730840: "Иван Вазово",
  732894: "Брестово",
  7874401: "Златарево",
  8643867: "Траката",
  12032090: "Мокришани",
  12216866: "Долно Големанци",
  12688986: "Изгрев",
  12689010: "Абланица",
  12750119: "Блато",
  12750126: "Касъмли",
  13060409: "Звездица",
  13060412: "Елхово",
};

/** Villages that GeoNames lists in Bulgarian under the name of their neighbour. */
const OWN_NAME_BY_ID = {
  726599: "Ширината",
  732251: "Димовци",
};

/** Names still found in older birth certificates, so that searching for them works. */
const FORMER_NAMES = {
  Варна: "Сталин",
  Добрич: "Толбухин",
  Монтана: "Михайловград",
  Перник: "Димитрово",
  Шумен: "Коларовград",
};

/** GeoNames capitalises every word; Bulgarian does so only for proper names. */
const COMMON_NOUN =
  / (Махала|Дол|Село|Извор|Поле|Могила|Колиби|Река|Поляна|Чифлик|Вода|Камък|Бара|Кладенец|Баня|Бряг|Ливада|Рид|Връх|Вир|Гора|Бани)(?= |$)/g;

/** Names that GeoNames misspells. */
const CORRECTED = { Гюшево: "Гюешево", "Широка Лъка": "Широка лъка" };
const spelling = (name) =>
  CORRECTED[name] ??
  (name[0].toUpperCase() + name.slice(1)).replace(COMMON_NOUN, (word) => word.toLowerCase());

/** Bulgarian names by GeoNames id: current names first, the preferred one at the front. */
const bulgarian = new Map();
for await (const line of createInterface({
  input: createReadStream(join(dir, "alternateNamesV2.txt"), "utf8"),
})) {
  const [, id, language, name, preferred, , colloquial, historic] = line.split("\t");
  if (language !== "bg" || !CYRILLIC.test(name)) continue;
  const rank = historic ? 3 : colloquial ? 2 : preferred ? 0 : 1;
  if (!bulgarian.has(id)) bulgarian.set(id, []);
  bulgarian.get(id).push({ name: name.trim(), rank });
}
for (const names of bulgarian.values()) names.sort((a, b) => a.rank - b.rank);
const bgNames = (id) => [...new Set((bulgarian.get(id) ?? []).map(({ name }) => name))];
const currentBgName = (id) => bulgarian.get(id)?.find(({ rank }) => rank < 3)?.name;

const search = (text) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

function build(places, regionOf) {
  const regions = [];
  const zones = [];
  const index = (list, value) => {
    const at = list.indexOf(value);
    return at >= 0 ? at : list.push(value) - 1;
  };
  const sorted = [...places].sort((a, b) => b.population - a.population || a.id - b.id);
  return {
    source: `GeoNames ${date}, CC BY 4.0`,
    regions,
    zones,
    // [name, Latin name or "", region, latitude, longitude, zone, other names...]
    places: sorted.map((p) => {
      const aliases = OWN_NAME_BY_ID[p.id]
        ? []
        : bgNames(p.id).filter((name) => name.toLowerCase() !== p.label.toLowerCase());
      if (p.country === "BG" && p.population > 15000 && FORMER_NAMES[p.label])
        aliases.push(FORMER_NAMES[p.label]);
      const latin = search(p.ascii) === search(p.label) ? "" : p.ascii;
      const round = (x) => Math.round(x * 1e4) / 1e4;
      return [
        p.label,
        latin,
        index(regions, regionOf(p)),
        round(p.lat),
        round(p.lon),
        index(zones, p.zone),
        ...aliases,
      ];
    }),
  };
}

const distance = (a, b) => {
  const rad = Math.PI / 180;
  const x = (b.lon - a.lon) * rad * Math.cos(((a.lat + b.lat) / 2) * rad);
  return 6371 * Math.hypot(x, (b.lat - a.lat) * rad);
};

/** Two records of one name in one municipality, closer than this, are the same place. */
const SAME_PLACE_KM = 10;
const municipalityKey = (p) => `${p.label.toLowerCase()}|${p.admin1}|${p.admin2}`;

/** Keeps the most populous record of every place; between equals, one that is still inhabited. */
function withoutRepeats(places) {
  const deserted = (p) => Number(GONE.has(p.kind) || p.kind === "PPLL");
  const sorted = [...places].sort(
    (a, b) => b.population - a.population || deserted(a) - deserted(b) || a.id - b.id,
  );
  const kept = new Map();
  for (const p of sorted) {
    const same = kept.get(municipalityKey(p)) ?? [];
    if (same.some((other) => distance(p, other) < SAME_PLACE_KM)) continue;
    kept.set(municipalityKey(p), [...same, p]);
  }
  return [...kept.values()].flat();
}

/** „край Леново“ for namesakes in one municipality that lie too far apart to be one place. */
function neighbourOf(places) {
  const count = new Map();
  for (const p of places) count.set(municipalityKey(p), (count.get(municipalityKey(p)) ?? 0) + 1);
  return (p) => {
    if (count.get(municipalityKey(p)) < 2) return "";
    const others = places.filter((o) => o !== p && !GONE.has(o.kind) && o.kind !== "PPLL");
    const nearest = others.reduce((a, b) => (distance(p, b) < distance(p, a) ? b : a));
    return `край ${nearest.label}, `;
  };
}

/** Some records are only notes: „Redford DUPLICATE OF https://www.geonames.org/5006917/…“. */
const DUPLICATE_NOTE = /\s*\bDUPLICATE OF\b.*?(?:geonames\.org\/(\d+)\S*)?$/i;

/** Cleans such names and leaves the record out when the one it repeats is in the list. */
function withoutDuplicateNotes(places) {
  const ids = new Set(places.map((p) => p.id));
  return places
    .filter((p) => !ids.has(DUPLICATE_NOTE.exec(p.name)?.[1]))
    .map((p) => ({
      ...p,
      name: p.name.replace(DUPLICATE_NOTE, ""),
      ascii: p.ascii.replace(DUPLICATE_NOTE, ""),
    }));
}

/** Appends a wider unit to the region when two places would otherwise read the same. */
function disambiguate(places, regionOf, detailOf) {
  const count = new Map();
  const key = (p) => `${p.label}|${regionOf(p)}`;
  for (const p of places) count.set(key(p), (count.get(key(p)) ?? 0) + 1);
  return (p) => {
    const detail = count.get(key(p)) > 1 ? detailOf(p) : "";
    return detail ? `${detail}, ${regionOf(p)}` : regionOf(p);
  };
}

// Bulgaria: every populated place except city districts (PPLX).
const bgAll = rows("BG.txt").map(place);
const missing = [];
const bgNamed = bgAll
  .filter((p) => p.featureClass === "P" && p.kind !== "PPLX")
  .flatMap((p) => {
    const label =
      OWN_NAME_BY_ID[p.id] ??
      bgNames(p.id)[0] ??
      p.alternates.find((name) => CYRILLIC.test(name)) ??
      CYRILLIC_BY_ID[p.id];
    if (!label) missing.push(`${p.id} ${p.name} ${p.kind}`);
    return label ? [{ ...p, label: spelling(label) }] : [];
  });
const bgPlaces = withoutRepeats(bgNamed);
const neighbour = neighbourOf(bgPlaces);
const unit = (kind, code) => {
  const found = bgAll.find((p) => p.kind === kind && code(p));
  return found && (bgNames(found.id)[0] ?? found.name);
};
const strip = (name) => name?.replace(/^(Област|Община|област|община)\s+/, "") ?? "";
const oblasts = new Map();
const municipalities = new Map();
for (const p of bgPlaces) {
  if (!oblasts.has(p.admin1))
    oblasts.set(p.admin1, strip(unit("ADM1", (a) => a.admin1 === p.admin1)));
  if (!municipalities.has(p.admin2))
    municipalities.set(p.admin2, strip(unit("ADM2", (a) => a.admin2 === p.admin2)));
}
const oblast = (p) => {
  const name = oblasts.get(p.admin1);
  if (!name) return "България";
  if (name === "София град") return "София-град";
  return name.endsWith("област") ? name : `обл. ${name}`;
};
const bg = build(
  bgPlaces,
  disambiguate(bgPlaces, oblast, (p) =>
    municipalities.get(p.admin2) ? `${neighbour(p)}общ. ${municipalities.get(p.admin2)}` : "",
  ),
);

// The rest of the world: cities over 15,000 people and capitals.
const countries = new Map(rows("countryInfo.txt").map((row) => [row[0], row]));
const countryName = (code) => {
  const row = countries.get(code);
  return (row && currentBgName(row[16])) ?? row?.[4] ?? code;
};
const admin1 = new Map(rows("admin1CodesASCII.txt").map((row) => [row[0], row]));
const worldPlaces = withoutDuplicateNotes(rows("cities15000.txt").map(place))
  .filter((p) => p.country !== "BG" && !GONE.has(p.kind))
  .map((p) => ({ ...p, label: currentBgName(p.id) ?? p.name }));
const world = build(
  worldPlaces,
  disambiguate(
    worldPlaces,
    (p) => countryName(p.country),
    (p) => {
      const row = admin1.get(`${p.country}.${p.admin1}`);
      return row ? (currentBgName(row[3]) ?? row[1]) : "";
    },
  ),
);

mkdirSync("public/geo", { recursive: true });
for (const [name, data] of Object.entries({ bg, world })) {
  writeFileSync(`public/geo/${name}.json`, JSON.stringify(data) + "\n");
  console.log(name, data.places.length, "places,", data.regions.length, "regions");
}
console.log("without a Cyrillic name:", missing.length, missing.slice(0, 20));
