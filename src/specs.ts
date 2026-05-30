import type { DeckSpec } from "./types.js";

/** The four standard suits: Spades, Hearts, Diamonds, Clubs. */
export const STANDARD_SUITS = ["S", "H", "D", "C"] as const;

/** Standard 52-card deck. Ranks are ace-low ordered (A weakest .. K strongest). */
export const STANDARD_52: DeckSpec = {
  ranks: ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"],
  suits: STANDARD_SUITS,
};

/** Euchre deck: 9, 10, J, Q, K, A in four suits (24 cards). */
export const EUCHRE_24: DeckSpec = {
  ranks: ["9", "10", "J", "Q", "K", "A"],
  suits: STANDARD_SUITS,
};

/**
 * Pinochle deck: 9, J, Q, K, 10, A — each present twice — in four suits (48 cards).
 *
 * Ranks are ordered by pinochle strength, low to high: 9, J, Q, K, 10, A.
 * The doubling is produced by building two decks from this spec (see
 * {@link createDeck}, which honors duplicate ranks listed in the spec).
 */
export const PINOCHLE_48: DeckSpec = {
  ranks: ["9", "9", "J", "J", "Q", "Q", "K", "K", "10", "10", "A", "A"],
  suits: STANDARD_SUITS,
};
