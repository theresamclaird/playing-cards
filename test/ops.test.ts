import { describe, it, expect } from "vitest";
import {
  createDeck,
  shuffle,
  cut,
  draw,
  deal,
  createRng,
  type Card,
  type Rng,
} from "../src/index";

const ids = (cards: Card[]) => cards.map((c) => c.id);
const sortedIds = (cards: Card[]) => ids(cards).slice().sort();

// A tiny 4-card deck for hand-computable assertions.
const tiny = () => createDeck({ ranks: ["A", "B", "C", "D"], suits: ["X"] });

describe("shuffle", () => {
  it("returns a permutation (same multiset of cards)", () => {
    const deck = createDeck();
    const out = shuffle(deck, createRng(1));
    expect(out).toHaveLength(deck.length);
    expect(sortedIds(out)).toEqual(sortedIds(deck));
  });

  it("does not mutate the input and returns a new array", () => {
    const deck = createDeck();
    const before = ids(deck);
    const out = shuffle(deck, createRng(1));
    expect(ids(deck)).toEqual(before); // input untouched
    expect(out).not.toBe(deck); // new reference
  });

  it("is deterministic for a given seed", () => {
    const deck = createDeck();
    expect(ids(shuffle(deck, createRng(99)))).toEqual(ids(shuffle(deck, createRng(99))));
  });

  it("makes the exact Fisher-Yates swaps for a mock RNG (always 0)", () => {
    // rng()=0 => every j=0 => [A,B,C,D] becomes [B,C,D,A]
    const zero: Rng = () => 0;
    expect(ids(shuffle(tiny(), zero))).toEqual(["BX", "CX", "DX", "AX"]);
  });

  it("leaves order unchanged when the mock RNG forces self-swaps", () => {
    // rng ~ 1 => every j=i => no movement
    const high: Rng = () => 0.9999999;
    expect(ids(shuffle(tiny(), high))).toEqual(["AX", "BX", "CX", "DX"]);
  });

  it("is statistically uniform (no positional bias)", () => {
    const deck = createDeck({ ranks: ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"], suits: ["S"] });
    const N = 13000;
    const rng = createRng(12345);
    const topCounts = new Map<string, number>();
    for (let i = 0; i < N; i++) {
      const top = shuffle(deck, rng)[0] as Card;
      topCounts.set(top.id, (topCounts.get(top.id) ?? 0) + 1);
    }
    const expected = N / deck.length; // 1000
    // every card should land on top, within a generous ±20% band
    expect(topCounts.size).toBe(deck.length);
    for (const count of topCounts.values()) {
      expect(count).toBeGreaterThan(expected * 0.8);
      expect(count).toBeLessThan(expected * 1.2);
    }
  });
});

describe("cut", () => {
  it("cuts at an exact position (bottom over top)", () => {
    const deck = createDeck({ ranks: ["0", "1", "2", "3", "4"], suits: ["X"] });
    // ids: 0X,1X,2X,3X,4X ; cut at 2 => 2X,3X,4X,0X,1X
    expect(ids(cut(deck, { position: 2 }))).toEqual(["2X", "3X", "4X", "0X", "1X"]);
  });

  it("cut at 0 or length is a no-op in order", () => {
    const deck = tiny();
    expect(ids(cut(deck, { position: 0 }))).toEqual(ids(deck));
    expect(ids(cut(deck, { position: deck.length }))).toEqual(ids(deck));
  });

  it("cuts by fraction", () => {
    const deck = createDeck(); // 52
    const out = cut(deck, { fraction: 0.5 });
    expect(out[0]).toBe(deck[26]);
  });

  it("preserves the multiset (random range cut)", () => {
    const deck = createDeck();
    const out = cut(deck, { range: [0.2, 0.8], rng: createRng(3) });
    expect(sortedIds(out)).toEqual(sortedIds(deck));
  });

  it("throws on invalid options", () => {
    const deck = createDeck();
    expect(() => cut(deck, { position: 999 })).toThrow(RangeError);
    expect(() => cut(deck, { position: -1 })).toThrow(RangeError);
    expect(() => cut(deck, { fraction: 1.5 })).toThrow(RangeError);
    expect(() => cut(deck, { range: [0.8, 0.2] })).toThrow(RangeError);
  });
});

describe("draw", () => {
  it("draws one card by default", () => {
    const deck = createDeck();
    const { drawn, rest } = draw(deck);
    expect(drawn).toHaveLength(1);
    expect(rest).toHaveLength(51);
    expect(drawn[0]).toBe(deck[0]);
  });

  it("draws n cards", () => {
    const { drawn, rest } = draw(createDeck(), 5);
    expect(drawn).toHaveLength(5);
    expect(rest).toHaveLength(47);
  });

  it("clamps on over-draw", () => {
    const deck = tiny(); // 4
    const { drawn, rest } = draw(deck, 10);
    expect(drawn).toHaveLength(4);
    expect(rest).toHaveLength(0);
  });

  it("does not mutate the input", () => {
    const deck = createDeck();
    const before = ids(deck);
    draw(deck, 3);
    expect(ids(deck)).toEqual(before);
  });

  it("throws on invalid n", () => {
    expect(() => draw(createDeck(), -1)).toThrow(RangeError);
    expect(() => draw(createDeck(), 1.5)).toThrow(RangeError);
  });
});

describe("deal", () => {
  it("deals the right counts", () => {
    const { hands, rest } = deal(createDeck(), { hands: 4, perHand: 5 });
    expect(hands).toHaveLength(4);
    expect(hands.every((h) => h.length === 5)).toBe(true);
    expect(rest).toHaveLength(32);
  });

  it("round-robin distributes one card at a time", () => {
    const deck = createDeck({ ranks: ["0", "1", "2", "3", "4", "5"], suits: ["X"] });
    const { hands } = deal(deck, { hands: 2, perHand: 3 });
    expect(ids(hands[0]!)).toEqual(["0X", "2X", "4X"]);
    expect(ids(hands[1]!)).toEqual(["1X", "3X", "5X"]);
  });

  it("sequential gives each hand a full block", () => {
    const deck = createDeck({ ranks: ["0", "1", "2", "3", "4", "5"], suits: ["X"] });
    const { hands } = deal(deck, { hands: 2, perHand: 3, mode: "sequential" });
    expect(ids(hands[0]!)).toEqual(["0X", "1X", "2X"]);
    expect(ids(hands[1]!)).toEqual(["3X", "4X", "5X"]);
  });

  it("clamps when there aren't enough cards", () => {
    const deck = tiny(); // 4 cards
    const { hands, rest } = deal(deck, { hands: 3, perHand: 5 });
    const total = hands.reduce((n, h) => n + h.length, 0);
    expect(total).toBe(4);
    expect(rest).toHaveLength(0);
  });

  it("throws on invalid arguments", () => {
    expect(() => deal(createDeck(), { hands: 0, perHand: 5 })).toThrow(RangeError);
    expect(() => deal(createDeck(), { hands: 2, perHand: -1 })).toThrow(RangeError);
  });
});
