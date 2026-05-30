/**
 * Core type definitions for the playing-cards library.
 */

/** A card's suit. Standard suits are "S", "H", "D", "C", but any string is valid. */
export type Suit = string;

/** A card's rank, e.g. "A", "2" .. "10", "J", "Q", "K". Any string is valid. */
export type Rank = string;

/**
 * A single card.
 *
 * `id` is a stable, unique identifier suitable for use as a React `key`.
 * For a single deck it is `rank + suit` (e.g. "AS"); within a multi-deck shoe a
 * deck-index suffix keeps it unique across duplicate cards (e.g. "AS#0", "AS#1").
 * Game logic should compare on `rank`/`suit` and never parse `id`.
 */
export interface Card {
  rank: Rank;
  /** `null` for jokers, which have no suit. */
  suit: Suit | null;
  /** Stable unique identifier; safe as a React key. */
  id: string;
  /** Index of the source deck this card came from (0 for a single deck). */
  deck: number;
}

/**
 * Describes how to build a deck.
 *
 * The order of `ranks` defines rank strength, low to high: index 0 is weakest.
 * Put the ace last for ace-high games, first for ace-low games.
 */
export interface DeckSpec {
  readonly ranks: readonly Rank[];
  readonly suits: readonly Suit[];
  /** Number of jokers to append to each deck. Default 0. */
  readonly jokers?: number;
}

/** A random number generator returning a float in [0, 1), like `Math.random`. */
export type Rng = () => number;

/** How to deal cards across hands. */
export type DealMode = "roundRobin" | "sequential";

/**
 * Options for {@link cut}. Exactly one of `position`, `fraction`, or `range`.
 *
 * - `position`: cut at an exact index.
 * - `fraction`: cut proportionally (0..1).
 * - `range`: cut at a random index within a fractional band, e.g. `[0.1, 0.9]`.
 */
export type CutOptions =
  | { position: number }
  | { fraction: number }
  | { range: [number, number]; rng?: Rng };
