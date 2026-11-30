import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { hand: number[]; runLength: number };

const MAX_N = 100_000;
const MAX_V = 1_000_000_000;

/** `groups` runs of length k starting near each other; with `breakIt`, one card is moved by one. */
function make(g: Gen, groups: number, k: number, spread: number, breakIt: boolean, base = 0): Input {
  const hand: number[] = [];
  for (let r = 0; r < groups; r++) {
    const s = base + g.int(0, spread);
    for (let v = s; v < s + k; v++) hand.push(v);
  }
  if (breakIt) {
    const i = g.int(0, hand.length - 1);
    hand[i] = hand[i]! > 0 && g.bool() ? hand[i]! - 1 : hand[i]! + 1;
  }
  return { hand: g.shuffle(hand), runLength: k };
}

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [
      { hand: [5], runLength: 1 },
      { hand: [1, 2], runLength: 2 },
      { hand: [1, 3], runLength: 2 },
      { hand: [1, 2, 3], runLength: 2 },
      { hand: [2, 1, 2, 3, 3, 4], runLength: 3 },
      { hand: [1, 1, 2, 2, 3, 3], runLength: 2 },
      { hand: [1, 2, 2, 3, 3, 4], runLength: 2 },
      { hand: [0, 0, 1, 1], runLength: 2 },
      { hand: [999_999_999, 1_000_000_000], runLength: 2 },
      { hand: [7, 7, 7, 7], runLength: 1 },
    ];
    for (let r = 0; r < 12; r++) t.push(make(g, g.int(1, 4), g.int(1, 4), 5, g.bool()));
    for (let r = 0; r < 4; r++) t.push(make(g, g.int(200, 2000), g.int(2, 8), 1000, g.bool(), g.int(0, MAX_V - 2000)));
    t.push(make(g, MAX_N / 2, 2, 1000, false));
    t.push(make(g, MAX_N / 2, 2, 1000, true));
    t.push(make(g, 1, MAX_N, 0, false));
    t.push(make(g, MAX_N / 4, 4, 100_000, false, MAX_V - 200_000));
    t.push({ hand: Array.from({ length: MAX_N }, () => 42), runLength: 1 });
    return t;
  },

  stress(g) {
    if (g.bool(0.3)) {
      const hand = g.ints(g.int(1, 8), 0, 6);
      return { hand, runLength: g.int(1, Math.min(3, hand.length)) };
    }
    return make(g, g.int(1, 3), g.int(1, 3), 4, g.bool());
  },

  scale(g, n) {
    return make(g, Math.max(1, Math.floor(Math.min(MAX_N, n) / 2)), 2, 1000, false);
  },

  validate({ hand, runLength }) {
    const c = new Constraints().length(hand, 1, MAX_N, 'hand').intRange(runLength, 1, hand.length, 'runLength');
    for (const h of hand) c.intRange(h, 0, MAX_V, 'hand[i]');
    return c.result();
  },
});
