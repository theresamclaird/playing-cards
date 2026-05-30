import type { Rng } from "./types.js";

/**
 * Create a seedable pseudo-random number generator (mulberry32).
 *
 * Returns a function producing floats in [0, 1), like `Math.random`. Given the
 * same seed it always produces the same sequence — essential for reproducible
 * shuffles, replays, deterministic multiplayer, and stable tests.
 *
 * @param seed Optional seed. A number is used directly; a string is hashed.
 *   When omitted, a seed is derived from `Math.random` so each call differs.
 *
 * @example
 * const rng = createRng(42);
 * shuffle(deck, rng); // same result every run for seed 42
 */
export function createRng(seed?: number | string): Rng {
  let state = normalizeSeed(seed) >>> 0;
  return function mulberry32(): number {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function normalizeSeed(seed?: number | string): number {
  if (seed === undefined) {
    return (Math.random() * 0xffffffff) >>> 0;
  }
  if (typeof seed === "number") {
    return Math.trunc(seed);
  }
  // Hash a string seed with a small FNV-1a variant.
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
