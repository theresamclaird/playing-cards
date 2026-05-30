import type { Card, DeckSpec } from "./types.js";
import { STANDARD_52 } from "./specs.js";

const JOKER_RANK = "JOKER";

/**
 * Build cards for one or more decks from a spec, assigning globally-unique ids.
 *
 * The first occurrence of a given card keeps a clean id (e.g. "AS"); each
 * subsequent identical card — whether from another deck in a shoe or a
 * duplicate rank in the spec (Pinochle) — gets a `#n` suffix ("AS#1"). The
 * `deck` field always records the source deck index.
 */
function buildCards(spec: DeckSpec, deckCount: number): Card[] {
  const jokers = spec.jokers ?? 0;
  const seen = new Map<string, number>();
  const out: Card[] = [];

  const make = (rank: string, suit: string | null, deck: number): Card => {
    const base = suit === null ? JOKER_RANK : `${rank}${suit}`;
    const n = seen.get(base) ?? 0;
    seen.set(base, n + 1);
    return {
      rank: suit === null ? JOKER_RANK : rank,
      suit,
      id: n === 0 ? base : `${base}#${n}`,
      deck,
    };
  };

  for (let d = 0; d < deckCount; d++) {
    for (const suit of spec.suits) {
      for (const rank of spec.ranks) {
        out.push(make(rank, suit, d));
      }
    }
    for (let j = 0; j < jokers; j++) {
      out.push(make(JOKER_RANK, null, d));
    }
  }
  return out;
}

/**
 * Create a single ordered deck.
 *
 * @param spec Deck composition. Defaults to {@link STANDARD_52}.
 * @returns A new array of cards, ordered by suit then rank (jokers last).
 *
 * @example
 * const deck = createDeck();            // 52 cards
 * const euchre = createDeck(EUCHRE_24); // 24 cards
 */
export function createDeck(spec: DeckSpec = STANDARD_52): Card[] {
  return buildCards(spec, 1);
}

/**
 * Create a shoe: several decks combined into one ordered pile.
 *
 * @param deckCount Number of decks (must be a positive integer).
 * @param spec Deck composition for each deck. Defaults to {@link STANDARD_52}.
 * @returns A new array of all cards across all decks, with unique ids.
 *
 * @example
 * const shoe = createShoe(6); // 312 cards, a casino blackjack shoe
 */
export function createShoe(deckCount: number, spec: DeckSpec = STANDARD_52): Card[] {
  if (!Number.isInteger(deckCount) || deckCount < 1) {
    throw new RangeError(`deckCount must be a positive integer, got ${deckCount}`);
  }
  return buildCards(spec, deckCount);
}
