import { Constraints, defineGenerator } from '../../src/core/gen';

type Input = { nums: number[] };

const MAX_N = 8;

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [{ nums: [1] }, { nums: [-10] }, { nums: [1, 2] }, { nums: [10, -10] }, { nums: [3, 1, 2] }, { nums: [0, 1, 2, 3] }];
    for (let n = 1; n <= MAX_N; n++) t.push({ nums: g.distinctInts(n, -10, 10) });
    for (let r = 0; r < 4; r++) t.push({ nums: g.distinctInts(g.int(4, 6), -10, 10) });
    t.push({ nums: [8, 7, 6, 5, 4, 3, 2, 1] });
    t.push({ nums: g.distinctInts(MAX_N, -10, 10) });
    return t;
  },

  stress(g) {
    return { nums: g.distinctInts(g.int(1, 5), -5, 5) };
  },

  scale(g, n) {
    return { nums: g.distinctInts(Math.max(1, Math.min(MAX_N, n)), -10, 10) };
  },

  validate({ nums }) {
    const c = new Constraints().length(nums, 1, MAX_N, 'nums');
    for (const x of nums) c.intRange(x, -10, 10, 'nums[i]');
    c.check(new Set(nums).size === nums.length, 'all values must be different');
    return c.result();
  },
});
