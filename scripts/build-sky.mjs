/**
 * Builds the star map for /astrologia from d3-celestial (c) 2015 Olaf Frohn, BSD-3-Clause.
 *
 * Unpack the d3-celestial package (npm pack d3-celestial@0.7.35), then run:
 *
 *   node scripts/build-sky.mjs <package folder>
 *
 * Output: public/sky/stars.json (stars down to magnitude 5, constellation lines and the place of
 * each constellation's name; J2000 degrees) and public/licenses/d3-celestial.txt.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const FAINTEST = 5;

const [dir] = process.argv.slice(2);
if (!dir) throw new Error("Usage: node scripts/build-sky.mjs <d3-celestial package folder>");

const features = (file) => JSON.parse(readFileSync(join(dir, "data", file), "utf8")).features;
const round = (x) => Math.round(x * 100) / 100;

const stars = features("stars.6.json")
  .filter(({ properties }) => properties.mag <= FAINTEST)
  .map(({ properties, geometry }) => [...geometry.coordinates.map(round), properties.mag])
  .sort((a, b) => a[2] - b[2]);
const figures = features("constellations.lines.json");
const lines = figures.flatMap(({ geometry }) =>
  geometry.coordinates.map((line) => line.flat().map(round)),
);

/** The middle of a figure: the mean direction of the points its lines go through. */
function middle(points) {
  const rad = Math.PI / 180;
  const [x, y, z] = points
    .map(([ra, dec]) => [
      Math.cos(dec * rad) * Math.cos(ra * rad),
      Math.cos(dec * rad) * Math.sin(ra * rad),
      Math.sin(dec * rad),
    ])
    .reduce((a, b) => a.map((value, i) => value + b[i]));
  return [Math.atan2(y, x) / rad, Math.atan2(z, Math.hypot(x, y)) / rad].map(round);
}
const names = {};
// The Serpent has two halves; the first one keeps the name.
for (const { id, geometry } of figures) names[id] ??= middle(geometry.coordinates.flat());

const { version } = JSON.parse(readFileSync(join(dir, "package.json"), "utf8"));
mkdirSync("public/sky", { recursive: true });
writeFileSync(
  "public/sky/stars.json",
  `${JSON.stringify({
    source: `d3-celestial ${version}, (c) 2015 Olaf Frohn, BSD-3-Clause, /licenses/d3-celestial.txt`,
    stars,
    lines,
    names,
  })}\n`,
);
writeFileSync(
  "public/licenses/d3-celestial.txt",
  `The stars and constellation lines in /sky/stars.json are taken from d3-celestial ${version}
(https://github.com/ofrohn/d3-celestial), reduced to what this site draws.
Below is the licence of that project.

${readFileSync(join(dir, "LICENSE"), "utf8").replace(/\r/g, "").trim()}
`,
);
console.log(`${stars.length} stars, ${lines.length} lines, ${Object.keys(names).length} names`);
