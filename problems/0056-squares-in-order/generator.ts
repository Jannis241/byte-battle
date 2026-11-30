import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { nums: number[] };

const MAX_N = 100_000;
const V = 10_000;

const sorted = (g: Gen, n: number, lo: number, hi: number): Input => ({ nums: g.ints(n, lo, hi).sort((a, b) => a - b) });

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [
      { nums: [0] },
      { nums: [-V] },
      { nums: [-1, 1] },
      { nums: [-3, -2, -1] },
      { nums: [1, 2, 3] },
      { nums: [-2, -2, 2, 2] },
      { nums: [-V, 0, V] },
    ];
    for (let r = 0; r < 12; r++) t.push(sorted(g, g.int(1, 30), -20, 20));
    for (let r = 0; r < 4; r++) t.push(sorted(g, g.int(1000, 20_000), -V, V));
    t.push(sorted(g, MAX_N, -V, V));
    t.push(sorted(g, 40_000, -V, -1));
    t.push(sorted(g, 40_000, 0, V));
    return t;
  },

  stress(g) {
    return sorted(g, g.int(1, 10), -6, 6);
  },

  scale(g, n) {
    return sorted(g, Math.max(1, Math.min(MAX_N, n)), -V, V);
  },

  validate({ nums }) {
    const c = new Constraints().length(nums, 1, MAX_N, 'nums');
    for (const x of nums) c.intRange(x, -V, V, 'nums[i]');
    for (let i = 1; i < nums.length; i++) c.check(nums[i - 1]! <= nums[i]!, 'nums must be sorted');
    return c.result();
  },
});
