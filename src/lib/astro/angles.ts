export const RAD = Math.PI / 180;

/** Wraps degrees into 0–360. */
export const norm = (x: number) => ((x % 360) + 360) % 360;

/** Shortest distance between two longitudes, 0–180. */
export const separation = (a: number, b: number) => {
  const d = norm(a - b);
  return d > 180 ? 360 - d : d;
};

export const signOf = (lon: number) => Math.floor(norm(lon) / 30) % 12;

export const degreeInSign = (lon: number) => norm(lon) - signOf(lon) * 30;
