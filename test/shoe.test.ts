import { describe, it, expect } from "vitest";
import { Shoe, createRng } from "../src/index";

describe("Shoe", () => {
  it("starts full", () => {
    expect(new Shoe().cardsLeft).toBe(52);
    expect(new Shoe({ decks: 6 }).cardsLeft).toBe(312);
  });

  it("shuffle keeps the card count and is deterministic with a seed", () => {
    const a = new Shoe({ rng: createRng(5) }).shuffle();
    const b = new Shoe({ rng: createRng(5) }).shuffle();
    expect(a.cardsLeft).toBe(52);
    expect(a.peek(52).map((c) => c.id)).toEqual(b.peek(52).map((c) => c.id));
  });

  it("draw removes cards and clamps", () => {
    const shoe = new Shoe();
    expect(shoe.draw(2)).toHaveLength(2);
    expect(shoe.cardsLeft).toBe(50);
    const rest = shoe.draw(1000);
    expect(rest).toHaveLength(50);
    expect(shoe.cardsLeft).toBe(0);
  });

  it("deal removes cards and returns hands", () => {
    const shoe = new Shoe();
    const hands = shoe.deal(4, 5);
    expect(hands).toHaveLength(4);
    expect(shoe.cardsLeft).toBe(32);
  });

  it("burn moves cards to the discard pile", () => {
    const shoe = new Shoe();
    shoe.burn(3);
    expect(shoe.cardsLeft).toBe(49);
    expect(shoe.discarded).toHaveLength(3);
  });

  it("discard returns spent cards to the pile", () => {
    const shoe = new Shoe();
    const hand = shoe.draw(5);
    shoe.discard(hand);
    expect(shoe.discarded).toHaveLength(5);
  });

  it("reshuffle folds the discard pile back in", () => {
    const shoe = new Shoe();
    shoe.discard(shoe.draw(10));
    expect(shoe.cardsLeft).toBe(42);
    expect(shoe.discarded).toHaveLength(10);
    shoe.reshuffle();
    expect(shoe.cardsLeft).toBe(52);
    expect(shoe.discarded).toHaveLength(0);
  });

  it("peek does not remove cards", () => {
    const shoe = new Shoe();
    const peeked = shoe.peek(3);
    expect(peeked).toHaveLength(3);
    expect(shoe.cardsLeft).toBe(52);
  });

  it("needsReshuffle trips at the cut-card threshold", () => {
    const shoe = new Shoe({ cutCard: 40 });
    expect(shoe.needsReshuffle).toBe(false);
    shoe.draw(12);
    expect(shoe.cardsLeft).toBe(40);
    expect(shoe.needsReshuffle).toBe(true);
  });

  it("reset rebuilds a full ordered shoe", () => {
    const shoe = new Shoe();
    shoe.draw(20);
    shoe.discard(shoe.draw(10));
    shoe.reset();
    expect(shoe.cardsLeft).toBe(52);
    expect(shoe.discarded).toHaveLength(0);
  });

  it("supports method chaining", () => {
    const shoe = new Shoe({ rng: createRng(1) });
    expect(shoe.shuffle().cut().burn(1)).toBe(shoe);
    expect(shoe.cardsLeft).toBe(51);
  });
});
