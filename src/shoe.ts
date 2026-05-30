import type { Card, CutOptions, DealMode, DeckSpec, Rng } from "./types.js";
import { STANDARD_52 } from "./specs.js";
import { createShoe } from "./deck.js";
import { shuffle, cut, deal } from "./ops.js";
import { createRng } from "./rng.js";

/** Options for constructing a {@link Shoe}. */
export interface ShoeOptions {
  /** Number of decks. Default 1. */
  decks?: number;
  /** Deck composition. Default {@link STANDARD_52}. */
  spec?: DeckSpec;
  /** RNG for shuffling/cutting. Default a freshly seeded {@link createRng}. */
  rng?: Rng;
  /**
   * Penetration threshold: once `cardsLeft` falls to this value or below,
   * {@link Shoe.needsReshuffle} becomes true. Models a casino cut card.
   */
  cutCard?: number;
}

/**
 * A stateful pile of cards with a discard pile — the ergonomic, mutable API.
 *
 * Internally delegates to the library's pure functions. Drawing and dealing
 * remove cards from the shoe and return them; the caller decides when to send
 * them to the discard pile via {@link Shoe.discard}. {@link Shoe.reshuffle}
 * folds the discard pile back into the remaining cards. Cards already handed out
 * (and not yet discarded) are not tracked and are unaffected by a reshuffle.
 */
export class Shoe {
  private cards: Card[];
  private discardPile: Card[] = [];
  private readonly rng: Rng;
  private readonly decks: number;
  private readonly spec: DeckSpec;
  private readonly cutCard: number | undefined;

  constructor(opts: ShoeOptions = {}) {
    this.decks = opts.decks ?? 1;
    this.spec = opts.spec ?? STANDARD_52;
    this.rng = opts.rng ?? createRng();
    this.cutCard = opts.cutCard;
    this.cards = createShoe(this.decks, this.spec);
  }

  /** Shuffle the remaining cards in place. */
  shuffle(): this {
    this.cards = shuffle(this.cards, this.rng);
    return this;
  }

  /**
   * Cut the remaining cards. With no options, performs a random cut within the
   * middle 80% of the pile.
   */
  cut(opts?: CutOptions): this {
    this.cards = cut(this.cards, opts ?? { range: [0.1, 0.9], rng: this.rng });
    return this;
  }

  /** Draw `n` cards from the top. Clamps if fewer remain. */
  draw(n = 1): Card[] {
    const drawn = this.cards.slice(0, n);
    this.cards = this.cards.slice(drawn.length);
    return drawn;
  }

  /** Deal into `hands` hands of `perHand` cards each. Clamps if cards run out. */
  deal(hands: number, perHand: number, mode?: DealMode): Card[][] {
    const result = deal(this.cards, { hands, perHand, mode });
    this.cards = result.rest;
    return result.hands;
  }

  /** Move `n` cards from the top straight to the discard pile, unseen. */
  burn(n = 1): this {
    const burned = this.cards.slice(0, n);
    this.cards = this.cards.slice(burned.length);
    this.discardPile.push(...burned);
    return this;
  }

  /** Return cards (e.g. spent hands) to the discard pile. */
  discard(cards: readonly Card[]): this {
    this.discardPile.push(...cards);
    return this;
  }

  /** Fold the discard pile back into the remaining cards and shuffle. */
  reshuffle(): this {
    this.cards = shuffle(this.cards.concat(this.discardPile), this.rng);
    this.discardPile = [];
    return this;
  }

  /** Look at the top `n` cards without removing them. */
  peek(n = 1): Card[] {
    return this.cards.slice(0, n);
  }

  /** Number of cards remaining in the draw pile. */
  get cardsLeft(): number {
    return this.cards.length;
  }

  /** The discard pile (read-only view). */
  get discarded(): readonly Card[] {
    return this.discardPile;
  }

  /** True once the cut-card penetration threshold has been reached. */
  get needsReshuffle(): boolean {
    return this.cutCard !== undefined && this.cards.length <= this.cutCard;
  }

  /** Rebuild to a full, freshly ordered shoe and clear the discard pile. */
  reset(): this {
    this.cards = createShoe(this.decks, this.spec);
    this.discardPile = [];
    return this;
  }
}
