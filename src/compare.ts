import type { Card, DeckSpec } from "./types.js";
import { STANDARD_52 } from "./specs.js";

/**
 * Numeric strength of a card's rank: its index in `spec.ranks` (low to high).
 *
 * @returns The rank's index, or -1 if the rank isn't in the spec (e.g. jokers).
 */
export function rankValue(card: Card, spec: DeckSpec = STANDARD_52): number {
  return spec.ranks.indexOf(card.rank);
}

/** Order of a card's suit within the spec; suitless cards (jokers) sort last. */
function suitValue(card: Card, spec: DeckSpec): number {
  if (card.suit === null) return spec.suits.length;
  const i = spec.suits.indexOf(card.suit);
  return i === -1 ? spec.suits.length + 1 : i;
}

/**
 * Compare two cards by rank first, then by suit. Suitable for `Array.sort`.
 *
 * @returns Negative if `a` < `b`, positive if `a` > `b`, 0 if equal in order.
 */
export function compareCards(a: Card, b: Card, spec: DeckSpec = STANDARD_52): number {
  const r = rankValue(a, spec) - rankValue(b, spec);
  if (r !== 0) return r;
  return suitValue(a, spec) - suitValue(b, spec);
}

/**
 * Sort a hand for display: grouped by suit (in spec order), then by rank
 * ascending within each suit. Pure — returns a new array.
 */
export function sortHand(cards: readonly Card[], spec: DeckSpec = STANDARD_52): Card[] {
  return cards.slice().sort((a, b) => {
    const s = suitValue(a, spec) - suitValue(b, spec);
    if (s !== 0) return s;
    return rankValue(a, spec) - rankValue(b, spec);
  });
}
