import { Constraints, defineGenerator } from '../../src/core/gen';

type Input = { nums: number[] };

const MAX_N = 10;

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [{ nums: [7] }, { nums: [-10] }, { nums: [10, -10] }, { nums: [1, 2, 3] }];
    for (let n = 1; n <= MAX_N; n++) t.push({ nums: g.distinctInts(n, -10, 10) });
    for (let r = 0; r < 6; r++) t.push({ nums: g.distinctInts(g.int(4, MAX_N), -10, 10) });
    t.push({ nums: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] });
    t.push({ nums: [-10, -9, -8, -7, -6, 6, 7, 8, 9, 10] });
    return t;
  },

  stress(g) {
    return { nums: g.distinctInts(g.int(1, 6), -10, 10) };
  },

  scale(g, n) {
    return { nums: g.distinctInts(Math.max(1, Math.min(MAX_N, n)), -10, 10) };
  },

  validate({ nums }) {
    const c = new Constraints().length(nums, 1, MAX_N, 'nums');
    for (const x of nums) c.intRange(x, -10, 10, 'nums[i]');
    c.check(new Set(nums).size === nums.length, 'all values in nums must be different');
    return c.result();
  },
});
