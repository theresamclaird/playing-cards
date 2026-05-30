import type { Card, CutOptions, DealMode, Rng } from "./types.js";

/** Default RNG used when none is supplied. */
const defaultRng: Rng = Math.random;

function assertCount(n: number, name: string): void {
  if (!Number.isInteger(n) || n < 0) {
    throw new RangeError(`${name} must be a non-negative integer, got ${n}`);
  }
}

/**
 * Shuffle cards using the unbiased Fisher–Yates (Knuth) algorithm.
 *
 * Pure: the input is not mutated; a new array is returned. Pass a seeded
 * {@link Rng} for reproducible results.
 *
 * @param cards Cards to shuffle.
 * @param rng Optional RNG returning floats in [0, 1). Defaults to `Math.random`.
 * @returns A new, shuffled array containing exactly the same cards.
 */
export function shuffle(cards: readonly Card[], rng: Rng = defaultRng): Card[] {
  const out = cards.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = out[i] as Card;
    out[i] = out[j] as Card;
    out[j] = tmp;
  }
  return out;
}

/**
 * Cut the cards: split at an index and reassemble bottom-over-top.
 *
 * Pure: returns a new array. The cut index is chosen by exactly one of the
 * {@link CutOptions} forms — `position`, `fraction`, or random `range`.
 *
 * @throws RangeError on invalid options (out-of-range position/fraction, NaN,
 *   or an inverted range).
 */
export function cut(cards: readonly Card[], opts: CutOptions): Card[] {
  const len = cards.length;
  const position = resolveCutPosition(opts, len);
  return cards.slice(position).concat(cards.slice(0, position));
}

function resolveCutPosition(opts: CutOptions, len: number): number {
  if ("position" in opts) {
    const p = opts.position;
    if (!Number.isInteger(p) || p < 0 || p > len) {
      throw new RangeError(`cut position must be an integer in [0, ${len}], got ${p}`);
    }
    return p;
  }
  if ("fraction" in opts) {
    const f = opts.fraction;
    if (!Number.isFinite(f) || f < 0 || f > 1) {
      throw new RangeError(`cut fraction must be a number in [0, 1], got ${f}`);
    }
    return Math.round(f * len);
  }
  // range form
  const [lo, hi] = opts.range;
  if (!Number.isFinite(lo) || !Number.isFinite(hi) || lo < 0 || hi > 1 || lo > hi) {
    throw new RangeError(`cut range must be [lo, hi] with 0 <= lo <= hi <= 1, got [${lo}, ${hi}]`);
  }
  const rng = opts.rng ?? defaultRng;
  const t = lo + rng() * (hi - lo);
  return Math.floor(t * len);
}

/** The result of {@link draw}. */
export interface DrawResult {
  drawn: Card[];
  rest: Card[];
}

/**
 * Draw `n` cards from the top (front) of the pile.
 *
 * Over-draw clamps: asking for more cards than remain returns all of them
 * rather than throwing. Pure — returns new arrays.
 *
 * @param n Number of cards to draw. Defaults to 1.
 * @throws RangeError if `n` is negative or not an integer.
 */
export function draw(cards: readonly Card[], n = 1): DrawResult {
  assertCount(n, "draw count");
  return { drawn: cards.slice(0, n), rest: cards.slice(n) };
}

/** The result of {@link deal}. */
export interface DealResult {
  hands: Card[][];
  rest: Card[];
}

/**
 * Deal cards into hands.
 *
 * Over-draw clamps: if there aren't enough cards to fill every hand, hands are
 * filled as far as the cards allow and `rest` is empty. Pure — returns new
 * arrays.
 *
 * @param opts.hands Number of hands (positive integer).
 * @param opts.perHand Cards per hand (non-negative integer).
 * @param opts.mode `"roundRobin"` (default) deals one card to each hand in turn;
 *   `"sequential"` gives each hand a full block before moving on.
 * @throws RangeError on invalid `hands` or `perHand`.
 */
export function deal(
  cards: readonly Card[],
  opts: { hands: number; perHand: number; mode?: DealMode },
): DealResult {
  const { hands, perHand, mode = "roundRobin" } = opts;
  if (!Number.isInteger(hands) || hands < 1) {
    throw new RangeError(`hands must be a positive integer, got ${hands}`);
  }
  assertCount(perHand, "perHand");

  const result: Card[][] = Array.from({ length: hands }, () => []);
  let idx = 0;

  if (mode === "sequential") {
    for (let h = 0; h < hands; h++) {
      for (let c = 0; c < perHand && idx < cards.length; c++) {
        (result[h] as Card[]).push(cards[idx++] as Card);
      }
    }
  } else {
    for (let c = 0; c < perHand; c++) {
      for (let h = 0; h < hands && idx < cards.length; h++) {
        (result[h] as Card[]).push(cards[idx++] as Card);
      }
    }
  }

  return { hands: result, rest: cards.slice(idx) };
}
