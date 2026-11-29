import { Constraints, defineGenerator } from '../../src/core/gen';

type Input = { nums: number[] };

const V = 1_000_000_000;
const MAX_N = 100_000;

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [
      { nums: [42] },
      { nums: [1, 2] },
      { nums: [2, 1] },
      { nums: [5, 5, 5, 5] },
      { nums: [1, 3, 2, 4, 3, 5] },
      { nums: [V, -V, V - 1, -V + 1] },
      { nums: [10, 9, 2, 5, 3, 7, 101, 18] },
      { nums: [0, 1, 0, 3, 2, 3] },
    ];
    for (let r = 0; r < 10; r++) t.push({ nums: g.ints(g.int(2, 40), -20, 20) });
    for (let r = 0; r < 4; r++) t.push({ nums: g.ints(g.int(500, 5000), -V, V) });
    t.push({ nums: Array.from({ length: MAX_N }, (_, i) => i - 50_000) });
    t.push({ nums: Array.from({ length: MAX_N }, (_, i) => MAX_N - i) });
    t.push({ nums: g.ints(MAX_N, -V, V) });
    t.push({ nums: g.ints(MAX_N, 0, 1000) });
    return t;
  },

  stress(g) {
    return { nums: g.ints(g.int(1, 10), -5, 5) };
  },

  scale(g, n) {
    return { nums: g.ints(Math.max(1, n), -V, V) };
  },

  validate({ nums }) {
    const c = new Constraints().length(nums, 1, MAX_N, 'nums');
    for (const x of nums) c.intRange(x, -V, V, 'nums[i]');
    return c.result();
  },
});
