import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { nums: number[]; target: number };

const MAX_N = 20;
const MAX_SUM = 1000;

/** n numbers with a total of at most maxSum; the target is often reachable. */
function make(g: Gen, n: number, maxSum: number, zeroShare = 0.1): Input {
  const nums: number[] = [];
  let left = maxSum;
  for (let i = 0; i < n; i++) {
    const x = g.bool(zeroShare) ? 0 : g.int(0, Math.min(left, Math.ceil((2 * maxSum) / n)));
    nums.push(x);
    left -= x;
  }
  const total = nums.reduce((a, b) => a + b, 0);
  const target = g.bool(0.7) ? nums.reduce((a, x) => a + (g.bool() ? x : -x), 0) : g.int(-Math.min(MAX_SUM, total + 5), Math.min(MAX_SUM, total + 5));
  return { nums, target };
}

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [
      { nums: [0], target: 0 },
      { nums: [1], target: 1 },
      { nums: [1], target: -1 },
      { nums: [1], target: 2 },
      { nums: [1, 2], target: 2 },
      { nums: [0, 0, 0], target: 0 },
      { nums: [1000], target: -1000 },
      { nums: [7, 9, 3, 8, 0, 2, 4, 8, 3, 9], target: 0 },
    ];
    for (let r = 0; r < 12; r++) t.push(make(g, g.int(1, 8), 20));
    for (let r = 0; r < 4; r++) t.push(make(g, g.int(10, MAX_N), MAX_SUM));
    t.push({ nums: Array.from({ length: MAX_N }, () => 1), target: 0 });
    t.push({ nums: Array.from({ length: MAX_N }, () => 0), target: 0 });
    t.push({ nums: Array.from({ length: MAX_N }, () => 50), target: 0 });
    t.push(make(g, MAX_N, MAX_SUM, 0));
    return t;
  },

  stress(g) {
    return make(g, g.int(1, 8), 15);
  },

  scale(g, n) {
    return make(g, MAX_N, Math.max(1, Math.min(MAX_SUM, n)), 0);
  },

  validate({ nums, target }) {
    const c = new Constraints().length(nums, 1, MAX_N, 'nums').intRange(target, -1000, 1000, 'target');
    for (const x of nums) c.intRange(x, 0, 1000, 'nums[i]');
    c.check(nums.reduce((a, b) => a + b, 0) <= MAX_SUM, `sum(nums) <= ${MAX_SUM}`);
    return c.result();
  },
});
