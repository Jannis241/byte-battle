import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { nums: number[] };

const MAX_N = 200;
const MAX_V = 100;

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [[0], [5], [1, 1], [0, 0, 0], [2, 3], [9, 76, 64, 21], [1, 2, 3, 4, 5], [5, 0, 5], [100, 100, 100]].map((nums) => ({ nums }));
    for (let r = 0; r < 12; r++) t.push({ nums: g.ints(g.int(1, 7), 0, 9) });
    for (let r = 0; r < 4; r++) t.push({ nums: g.ints(g.int(20, 120), 0, MAX_V) });
    t.push({ nums: g.ints(MAX_N, 0, MAX_V) });
    t.push({ nums: Array.from({ length: MAX_N }, () => MAX_V) });
    t.push({ nums: Array.from({ length: MAX_N }, (_, i) => (i % 2 ? MAX_V : 0)) });
    return t;
  },

  stress(g) {
    return { nums: g.ints(g.int(1, 6), 0, 9) };
  },

  scale(g, n) {
    return { nums: g.ints(Math.max(1, Math.min(MAX_N, Math.round(Math.cbrt(n) * 8))), 0, MAX_V) };
  },

  validate({ nums }) {
    const c = new Constraints().length(nums, 1, MAX_N, 'nums');
    for (const x of nums) c.intRange(x, 0, MAX_V, 'nums[i]');
    return c.result();
  },
});
