// What all patterns share: dice that fall the same everywhere, and short path data.

export const TURN = 2 * Math.PI;

/** mulberry32: numbers from 0 to 1 that only depend on the seed. */
export function dice(seed: number): () => number {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** One decimal is a tenth of a pixel, and the same text on every machine. */
export const short = (n: number) => String(Math.round(n * 10) / 10 || 0);
export const point = (x: number, y: number) => `${short(x)} ${short(y)}`;
