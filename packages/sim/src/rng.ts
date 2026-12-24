/** Seeded generator (mulberry32). Integer-only, so it matches on every device. */
export interface Rng { s: number }

export const createRng = (seed: number): Rng => ({ s: seed | 0 });

export function nextFloat(rng: Rng): number {
  rng.s = (rng.s + 0x6d2b79f5) | 0;
  let t = Math.imul(rng.s ^ (rng.s >>> 15), 1 | rng.s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export const range = (rng: Rng, lo: number, hi: number): number => lo + (hi - lo) * nextFloat(rng);
