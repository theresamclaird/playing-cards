# playing-cards — Design

Package name: **@theresamclaird/playing-cards**

A zero-dependency TypeScript package for modeling playing cards: decks, multi-deck shoes, and the operations games need (shuffle, cut, draw, deal, discard, reshuffle). Usable from React, Node, or a Worker without modification.

**Locked decisions:** full scope (everything in this doc) for v1 · over-draw clamps, invalid input throws (§7) · package name above · no built-in display helpers (rendering left to the consumer) · presets = standard 52, Euchre, Pinochle, plus joker support.

## 1. Architecture: functional core, class shell

The heart of the library is **pure functions** — they take cards in and return new arrays, mutating nothing. On top sits an **optional `Shoe` class** that holds state and delegates to those functions.

Why both:

- **Pure functions** are immutable (a `shuffle` result is a new array reference, so it drops into React `useState` and triggers re-render correctly), tree-shakeable, and trivially testable. No framework coupling.
- **The `Shoe` class** is the ergonomic path for game code: `shoe.draw(2)` beats threading arrays through every call. It owns the current cards, the discard pile, and its own RNG instance so successive draws/shuffles advance deterministically.

One implementation, two front doors. Most people use the class; purists and bundle-size-sensitive users import the functions.

## 2. Card representation

```ts
type Suit = string;   // e.g. "S" | "H" | "D" | "C"
type Rank = string;   // e.g. "A" | "2" ... "10" | "J" | "Q" | "K"

interface Card {
  rank: Rank;
  suit: Suit | null;   // null for jokers
  id: string;          // stable, UNIQUE React key
  deck?: number;       // which source deck (for shoes); 0 for a single deck
}
```

An **object**, not a string (`"AS"`) or a number (0–51). Strings force everyone to parse; numbers break the instant someone wants jokers or a pinochle deck. The object carries a precomputed `id` so consumers get a ready-made React `key` for free.

**ID uniqueness is the part the obvious design gets wrong.** A 6-deck shoe has six aces of spades — if every one is `"AS"`, React keys collide and games can't tell copies apart. So:

- Single deck: `id = rank + suit` → `"AS"`, `"10H"`.
- Multi-deck shoe: append the deck index → `"AS#0"`, `"AS#1"`. The `deck` field carries the same info structurally.
- Jokers: `"JOKER#0"`, `"JOKER#1"`, … (suit is `null`).

`id` is for identity/keys only. Game logic should compare on `rank`/`suit`, never parse `id`.

## 3. Deck specification

Don't hardcode 52. A `DeckSpec` builds any deck:

```ts
interface DeckSpec {
  ranks: readonly Rank[];
  suits: readonly Suit[];
  jokers?: number;          // count of jokers to append, default 0
}

export const STANDARD_52: DeckSpec;   // ranks A,2..10,J,Q,K × suits S,H,D,C
export const EUCHRE_24: DeckSpec;     // 9,10,J,Q,K,A × four suits
export const PINOCHLE_48: DeckSpec;   // 9..A doubled
```

`STANDARD_52` ships as a preset so the common case is one call: `createDeck()`.

**Rank ordering / value.** Comparison and sorting need to know that K > Q and (sometimes) A is high or low. The spec's `ranks` array *is* the order — index = strength, low to high. For games where ace is high, put it last; where it's low, put it first; for A-2-3 wheel logic, that's game-level and out of scope. We expose helpers built off the spec rather than baking a value into every `Card` (keeps cards small and spec-agnostic):

```ts
export function rankValue(card: Card, spec?: DeckSpec): number;  // index in spec.ranks
export function compareCards(a: Card, b: Card, spec?: DeckSpec): number;
export function sortHand(cards: Card[], spec?: DeckSpec): Card[]; // by suit then rank
```

## 4. Randomness

A pluggable RNG so the whole library is deterministic on demand:

```ts
type Rng = () => number;                 // returns [0, 1), like Math.random
export function createRng(seed?: number | string): Rng;  // seedable (mulberry32)
```

- **Default** is `Math.random` when no `rng` is passed.
- **Seedable** `createRng(seed)` gives reproducible shuffles — essential for unit tests, replays, bug reports, and deterministic multiplayer. Cheap to add now, painful to retrofit.
- **Security-minded** users can pass a `crypto.getRandomValues`-backed `Rng`.

Every randomized function (`shuffle`, random-mode `cut`) takes an optional `rng`. The `Shoe` holds one `Rng` instance internally so its calls advance the same stream.

## 5. Operations

**Shuffle** — unbiased **Fisher–Yates (Knuth)**: iterate from the end, swap each element with a random earlier-or-equal index. Returns a new array.

```ts
export function shuffle(cards: Card[], rng?: Rng): Card[];
```

**Cut** — split at an index and reassemble bottom-over-top (a real cut). Index chosen three ways:

```ts
type CutOptions =
  | { position: number }              // exact index
  | { fraction: number }              // proportional, 0..1
  | { range: [number, number]; rng?: Rng };  // random within a fractional band

export function cut(cards: Card[], opts: CutOptions): Card[];
```

**Draw / Deal:**

```ts
export function draw(cards: Card[], n?: number): { drawn: Card[]; rest: Card[] };

export function deal(
  cards: Card[],
  opts: { hands: number; perHand: number; mode?: "roundRobin" | "sequential" }
): { hands: Card[][]; rest: Card[] };
```

- `draw` defaults to `n = 1`, takes from the top (index 0).
- `deal` supports **round-robin** (one card to each hand in turn — how cards are actually dealt) and **sequential** (a full block per hand). Round-robin is the default.

## 6. The `Shoe` class

```ts
class Shoe {
  constructor(opts?: {
    decks?: number;        // default 1
    spec?: DeckSpec;       // default STANDARD_52
    rng?: Rng;             // default createRng() — seeded for reproducibility
    cutCard?: number;      // penetration: reshuffle when <= this many cards remain
  });

  shuffle(): this;
  cut(opts?: CutOptions): this;        // random middle cut if no opts
  draw(n?: number): Card[];
  deal(hands: number, perHand: number, mode?: DealMode): Card[][];
  burn(n?: number): this;              // move n cards to discard unseen (blackjack)
  discard(cards: Card[]): this;        // return cards to the discard pile
  reshuffle(): this;                   // fold discards back in and shuffle

  peek(n?: number): Card[];            // look without drawing
  get cardsLeft(): number;
  get discarded(): readonly Card[];
  get needsReshuffle(): boolean;       // true once cutCard threshold is crossed
  reset(): this;                       // rebuild to a full, ordered shoe
}
```

Beyond the obvious shuffle/cut/draw/deal, this adds what real card games need:

- **Discard pile + `reshuffle()`** — most games cycle cards; without this you can only deal until empty.
- **`burn()`** — blackjack/poker burn cards.
- **`cutCard` / `needsReshuffle`** — a shoe in casino games isn't dealt to the last card; a cut card marks the reshuffle point (penetration). Modeling this is the difference between a toy and a usable blackjack engine.
- **`peek()`** — inspect upcoming cards without consuming them (tests, AI, debugging).

## 7. Error policy

Pick one rule and apply it everywhere: **clamp, don't throw, for over-draw.** Asking for more cards than remain returns what's left rather than throwing — games can check `cardsLeft` / result length. Throw only on genuinely invalid arguments (negative counts, `perHand`×`hands` is fine but `fraction` outside 0–1, NaN, etc.). This is a decision to lock down now since it shapes every signature — flag it if you'd rather it throw on over-draw.

## 8. Packaging

- **TypeScript** source; ship `.d.ts` types (big value for TS consumers, self-documenting for JS).
- **Dual ESM + CJS** build via `tsup`.
- `"sideEffects": false` and a clean `exports` map for tree-shaking.
- **Zero runtime dependencies.**
- Target **ES2018+** so it runs in React apps, Node servers, and Workers identically.
- **Vitest** for tests; the seedable RNG makes every shuffle/cut/deal assertion deterministic.

```jsonc
// package.json (shape)
{
  "type": "module",
  "sideEffects": false,
  "exports": {
    ".": { "types": "./dist/index.d.ts", "import": "./dist/index.js", "require": "./dist/index.cjs" }
  },
  "files": ["dist"]
}
```

## 9. Proposed file layout

```
CardsJS/
  src/
    types.ts        # Card, Suit, Rank, DeckSpec, Rng, CutOptions
    specs.ts        # STANDARD_52, EUCHRE_24, PINOCHLE_48
    rng.ts          # createRng (mulberry32)
    deck.ts         # createDeck, createShoe
    ops.ts          # shuffle, cut, draw, deal
    compare.ts      # rankValue, compareCards, sortHand
    shoe.ts         # Shoe class
    index.ts        # public exports
  test/             # vitest specs mirroring src
  package.json
  tsconfig.json
  tsup.config.ts
  README.md
```

## 10. Resolved decisions

1. **Package name** — `@theresamclaird/playing-cards`.
2. **Error policy** — over-draw **clamps** (returns what's left); invalid input (negatives, NaN, `fraction` outside 0–1) **throws**.
3. **Presets** — standard 52, Euchre 24, Pinochle 48, plus joker support; custom `DeckSpec` covers everything else.
4. **Display helpers** — none. The package stays pure data; rendering is the consumer's job. (No `format()`, no unicode suit symbols.)
5. **v1 scope** — ship everything in this doc, including the `Shoe` class with discard/reshuffle/burn/cutCard.

## 11. Build order (when we start)

1. `types.ts`, `specs.ts`, `rng.ts` — foundations.
2. `deck.ts` (createDeck/createShoe with unique IDs), with tests.
3. `ops.ts` (shuffle/cut/draw/deal) + `compare.ts`, with tests — using the seeded RNG for deterministic assertions.
4. `shoe.ts` (stateful class incl. discard/reshuffle/burn/cutCard), with tests.
5. `index.ts` exports, then packaging: `tsconfig`, `tsup.config.ts`, `package.json`, `README.md`.
6. Verify: `tsup` build produces working ESM + CJS + `.d.ts`, and the full Vitest suite passes.
```
