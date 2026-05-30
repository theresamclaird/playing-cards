import { describe, it, expect } from "vitest";
import {
  createDeck,
  createShoe,
  STANDARD_52,
  EUCHRE_24,
  PINOCHLE_48,
} from "../src/index";

const uniqueIds = (cards: { id: string }[]) => new Set(cards.map((c) => c.id)).size;

describe("createDeck", () => {
  it("builds a standard 52-card deck", () => {
    const deck = createDeck();
    expect(deck).toHaveLength(52);
    expect(uniqueIds(deck)).toBe(52);
  });

  it("gives clean ids in a single deck", () => {
    const deck = createDeck();
    expect(deck.some((c) => c.id === "AS")).toBe(true);
    expect(deck.every((c) => !c.id.includes("#"))).toBe(true);
  });

  it("supports jokers", () => {
    const deck = createDeck({ ...STANDARD_52, jokers: 2 });
    expect(deck).toHaveLength(54);
    const jokers = deck.filter((c) => c.suit === null);
    expect(jokers).toHaveLength(2);
    expect(jokers.every((j) => j.rank === "JOKER")).toBe(true);
    expect(uniqueIds(deck)).toBe(54);
  });

  it("builds Euchre (24) and keeps ids unique", () => {
    const deck = createDeck(EUCHRE_24);
    expect(deck).toHaveLength(24);
    expect(uniqueIds(deck)).toBe(24);
  });

  it("builds Pinochle (48) with duplicate ranks disambiguated", () => {
    const deck = createDeck(PINOCHLE_48);
    expect(deck).toHaveLength(48);
    // 2 nines of spades, but unique ids
    expect(deck.filter((c) => c.rank === "9" && c.suit === "S")).toHaveLength(2);
    expect(uniqueIds(deck)).toBe(48);
  });
});

describe("createShoe", () => {
  it("combines decks with unique ids", () => {
    const shoe = createShoe(6);
    expect(shoe).toHaveLength(312);
    expect(uniqueIds(shoe)).toBe(312);
  });

  it("records the source deck index", () => {
    const shoe = createShoe(2);
    expect(shoe.filter((c) => c.deck === 0)).toHaveLength(52);
    expect(shoe.filter((c) => c.deck === 1)).toHaveLength(52);
  });

  it("suffixes duplicate cards across decks", () => {
    const shoe = createShoe(2);
    const aces = shoe.filter((c) => c.rank === "A" && c.suit === "S");
    expect(aces.map((c) => c.id).sort()).toEqual(["AS", "AS#1"]);
  });

  it("throws on invalid deck counts", () => {
    expect(() => createShoe(0)).toThrow(RangeError);
    expect(() => createShoe(-1)).toThrow(RangeError);
    expect(() => createShoe(1.5)).toThrow(RangeError);
  });
});
