import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { nums: number[] };

const MAX_N = 10;

const make = (g: Gen, n: number, lo: number, hi: number): Input => ({ nums: g.ints(n, lo, hi) });

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [[7], [1, 1], [1, 2], [2, 1, 2], [3, 3, 3, 3], [-10, 10, -10, 10], [5, 5, 5, 5, 5, 5, 5, 5, 5, 5], [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]].map((nums) => ({ nums }));
    for (let r = 0; r < 8; r++) t.push(make(g, g.int(2, 7), 0, 3));
    for (let r = 0; r < 6; r++) t.push(make(g, MAX_N, -2, 2));
    t.push(make(g, MAX_N, -10, 10));
    return t;
  },

  stress(g) {
    return make(g, g.int(1, 6), 0, 2);
  },

  scale(g, n) {
    return make(g, Math.max(1, Math.min(MAX_N, n)), -10, 10);
  },

  validate({ nums }) {
    const c = new Constraints().length(nums, 1, MAX_N, 'nums');
    for (const x of nums) c.intRange(x, -10, 10, 'nums[i]');
    return c.result();
  },
});
