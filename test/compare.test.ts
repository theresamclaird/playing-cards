import { describe, it, expect } from "vitest";
import {
  createDeck,
  rankValue,
  compareCards,
  sortHand,
  STANDARD_52,
  type Card,
} from "../src/index";

const card = (rank: string, suit: string | null): Card => ({ rank, suit, id: `${rank}${suit}`, deck: 0 });

describe("rankValue", () => {
  it("returns the index in spec.ranks", () => {
    expect(rankValue(card("A", "S"))).toBe(0);
    expect(rankValue(card("K", "S"))).toBe(STANDARD_52.ranks.length - 1);
  });

  it("returns -1 for ranks not in the spec (jokers)", () => {
    expect(rankValue(card("JOKER", null))).toBe(-1);
  });
});

describe("compareCards", () => {
  it("orders by rank, then suit", () => {
    expect(compareCards(card("A", "S"), card("K", "S"))).toBeLessThan(0);
    expect(compareCards(card("K", "S"), card("A", "S"))).toBeGreaterThan(0);
    // same rank, suit order S < H
    expect(compareCards(card("A", "S"), card("A", "H"))).toBeLessThan(0);
  });
});

describe("sortHand", () => {
  it("groups by suit then sorts by rank ascending", () => {
    const hand = [card("K", "H"), card("A", "S"), card("2", "H"), card("Q", "S")];
    const sorted = sortHand(hand);
    expect(sorted.map((c) => c.id)).toEqual(["AS", "QS", "2H", "KH"]);
  });

  it("does not mutate the input", () => {
    const hand = [card("K", "H"), card("A", "S")];
    const before = hand.map((c) => c.id);
    sortHand(hand);
    expect(hand.map((c) => c.id)).toEqual(before);
  });

  it("places jokers last", () => {
    const hand = [card("JOKER", null), card("A", "S")];
    expect(sortHand(hand).map((c) => c.rank)).toEqual(["A", "JOKER"]);
  });
});
