/**
 * Deterministic PRNG and 2D value-noise utilities.
 *
 * Replaces `Math.random()` across procedural textures, geometry undulations,
 * and particle seeds so renders are 100% reproducible across sessions and devices.
 */

export type RngFn = () => number;

/** Mulberry32 fast 32-bit seeded PRNG returning values in `[0, 1)`. */
export function createRng(seed: number): RngFn {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash2i(ix: number, iy: number, seed: number): number {
  let h = (Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(seed, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Smooth 2D value noise in `[0, 1]` with horizontal tile period for seamless U wrap. */
export function tileableNoise2D(x: number, y: number, periodX: number, seed: number): number {
  const ix0 = Math.floor(x);
  const iy0 = Math.floor(y);
  const fx = x - ix0;
  const fy = y - iy0;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);

  const wx0 = ((ix0 % periodX) + periodX) % periodX;
  const wx1 = (wx0 + 1) % periodX;

  const n00 = hash2i(wx0, iy0, seed);
  const n10 = hash2i(wx1, iy0, seed);
  const n01 = hash2i(wx0, iy0 + 1, seed);
  const n11 = hash2i(wx1, iy0 + 1, seed);

  const nx0 = n00 + (n10 - n00) * ux;
  const nx1 = n01 + (n11 - n01) * ux;
  return nx0 + (nx1 - nx0) * uy;
}

/** Two-octave tileable fractional Brownian motion in `[0, 1]`. */
export function tileableFbm2D(x: number, y: number, periodX: number, seed: number): number {
  const o1 = tileableNoise2D(x, y, periodX, seed);
  const o2 = tileableNoise2D(x * 2, y * 2, periodX * 2, seed + 97);
  return o1 * 0.68 + o2 * 0.32;
}
