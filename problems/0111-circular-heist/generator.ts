import { Constraints, defineGenerator } from '../../src/core/gen';

type Input = { nums: number[] };

const MAX_N = 100_000;
const V = 10_000;

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [[0], [7], [1, 2], [2, 1], [3, 1, 3], [1, 3, 1], [5, 1, 1, 5], [V, 0, 0, V, 0]].map((nums) => ({ nums }));
    for (let r = 0; r < 12; r++) t.push({ nums: g.ints(g.int(1, 20), 0, 20) });
    for (let r = 0; r < 4; r++) t.push({ nums: g.ints(g.int(1000, 20_000), 0, V) });
    t.push({ nums: g.ints(MAX_N, 0, V) });
    t.push({ nums: Array.from({ length: MAX_N - 1 }, () => V) });
    return t;
  },

  stress(g) {
    return { nums: g.ints(g.int(1, 10), 0, 9) };
  },

  scale(g, n) {
    return { nums: g.ints(Math.max(1, Math.min(MAX_N, n)), 0, V) };
  },

  validate({ nums }) {
    const c = new Constraints().length(nums, 1, MAX_N, 'nums');
    for (const x of nums) c.intRange(x, 0, V, 'nums[i]');
    return c.result();
  },
});
