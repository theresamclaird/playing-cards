/**
 * @theresamclaird/playing-cards
 *
 * Zero-dependency toolkit for modeling playing cards. A pure functional core
 * plus an optional stateful {@link Shoe} class.
 */

export type {
  Card,
  Suit,
  Rank,
  DeckSpec,
  Rng,
  DealMode,
  CutOptions,
} from "./types.js";

export { STANDARD_SUITS, STANDARD_52, EUCHRE_24, PINOCHLE_48 } from "./specs.js";
export { createRng } from "./rng.js";
export { createDeck, createShoe } from "./deck.js";
export {
  shuffle,
  cut,
  draw,
  deal,
  type DrawResult,
  type DealResult,
} from "./ops.js";
export { rankValue, compareCards, sortHand } from "./compare.js";
export { Shoe, type ShoeOptions } from "./shoe.js";
