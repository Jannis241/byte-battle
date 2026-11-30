import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { candidates: number[]; target: number };

const MAX_N = 100;

const make = (g: Gen, n: number, lo: number, hi: number, target = g.int(1, 30)): Input => ({ candidates: g.ints(n, lo, hi), target });

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [
      { candidates: [1], target: 1 },
      { candidates: [1], target: 2 },
      { candidates: [1, 1], target: 2 },
      { candidates: [50], target: 30 },
      { candidates: [2, 2, 2, 3, 3], target: 7 },
      { candidates: Array.from({ length: MAX_N }, () => 1), target: 30 },
      { candidates: Array.from({ length: MAX_N }, (_, i) => (i % 30) + 1), target: 30 },
    ];
    for (let r = 0; r < 10; r++) t.push(make(g, g.int(1, 10), 1, 8, g.int(1, 15)));
    for (let r = 0; r < 4; r++) t.push(make(g, MAX_N, 1, 50));
    t.push(make(g, MAX_N, 1, 10, 30));
    t.push(make(g, MAX_N, 1, 3, 30));
    return t;
  },

  stress(g) {
    return make(g, g.int(1, 8), 1, 5, g.int(1, 10));
  },

  scale(g, n) {
    return make(g, Math.max(1, Math.min(MAX_N, n)), 1, 50, 30);
  },

  validate({ candidates, target }) {
    const c = new Constraints().length(candidates, 1, MAX_N, 'candidates').intRange(target, 1, 30, 'target');
    for (const x of candidates) c.intRange(x, 1, 50, 'candidates[i]');
    return c.result();
  },
});
