import { Constraints, defineGenerator } from '../../src/core/gen';

type Input = { nums: number[] };

const MAX_N = 200;

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [[1], [2, 2], [1, 2], [3, 3, 3, 3], [1, 1, 1, 1, 1, 1, 6], [100, 99, 1], [2, 2, 3, 5]].map((nums) => ({ nums }));
    for (let r = 0; r < 10; r++) t.push({ nums: g.ints(g.int(1, 12), 1, 20) });
    for (let r = 0; r < 4; r++) t.push({ nums: g.ints(g.int(50, MAX_N), 1, 100) });
    // even total, but every number is even and half the total is odd: impossible
    t.push({ nums: [...Array.from({ length: MAX_N - 1 }, () => 100), 2] });
    t.push({ nums: Array.from({ length: MAX_N }, () => 2 * g.int(1, 50)) });
    t.push({ nums: [...Array.from({ length: MAX_N - 2 }, () => 1), 100, 100] });
    t.push({ nums: [...Array.from({ length: 100 }, () => 100), ...Array.from({ length: 100 }, () => 99)] });
    return t;
  },

  stress(g) {
    return { nums: g.ints(g.int(1, 8), 1, 10) };
  },

  scale(g, n) {
    return { nums: [...Array.from({ length: Math.max(2, Math.min(MAX_N, n)) - 1 }, () => 100), 2] };
  },

  validate({ nums }) {
    const c = new Constraints().length(nums, 1, MAX_N, 'nums');
    for (const x of nums) c.intRange(x, 1, 100, 'nums[i]');
    return c.result();
  },
});
