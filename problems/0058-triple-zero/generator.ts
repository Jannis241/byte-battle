import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { nums: number[] };

const MAX_N = 3000;
const V = 100_000;

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [
      { nums: [0, 0, 0] },
      { nums: [1, 2, 3] },
      { nums: [-1, 0, 1] },
      { nums: [-2, 0, 0, 2, 2] },
      { nums: [-V, V, 0] },
      { nums: [3, -2, -1, 0, 1, 2, -3] },
      { nums: [-4, -2, -2, -2, 0, 1, 2, 2, 2, 3, 3, 4, 4, 6, 6] },
    ];
    for (let r = 0; r < 12; r++) t.push({ nums: g.ints(g.int(3, 30), -8, 8) });
    for (let r = 0; r < 3; r++) t.push({ nums: g.ints(g.int(200, 1000), -1000, 1000) });
    t.push({ nums: g.ints(MAX_N, -V, V) });
    t.push({ nums: g.ints(MAX_N, -50, 50) });
    t.push({ nums: Array.from({ length: MAX_N }, () => 0) });
    t.push({ nums: Array.from({ length: MAX_N }, (_, i) => (i % 301) - 150) });
    return t;
  },

  stress(g) {
    return { nums: g.ints(g.int(3, 9), -4, 4) };
  },

  scale(g, n) {
    return { nums: g.ints(Math.max(3, Math.min(MAX_N, n)), -V, V) };
  },

  validate({ nums }) {
    const c = new Constraints().length(nums, 3, MAX_N, 'nums');
    for (const x of nums) c.intRange(x, -V, V, 'nums[i]');
    return c.result();
  },
});
