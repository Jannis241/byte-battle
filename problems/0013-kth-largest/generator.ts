import { Constraints, defineGenerator } from '../../src/core/gen';

type Input = { nums: number[]; k: number };

const V = 1_000_000_000;
const MAX_N = 100_000;

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [
      { nums: [1], k: 1 },
      { nums: [2, 1], k: 1 },
      { nums: [2, 1], k: 2 },
      { nums: [7, 7, 7, 7], k: 3 },
      { nums: [V, -V, 0], k: 2 },
      { nums: [-1, -2, -3, -4, -5], k: 5 },
      { nums: [3, 2, 3, 1, 2, 4, 5, 5, 6], k: 4 },
    ];
    for (let r = 0; r < 10; r++) {
      const n = g.int(2, 40);
      t.push({ nums: g.ints(n, -50, 50), k: g.int(1, n) });
    }
    for (let r = 0; r < 4; r++) {
      const n = g.int(1000, 10_000);
      t.push({ nums: g.ints(n, -V, V), k: g.int(1, n) });
    }
    t.push({ nums: g.ints(MAX_N, -V, V), k: MAX_N / 2 });
    t.push({ nums: g.ints(MAX_N, 0, 3), k: g.int(1, MAX_N) });
    t.push({ nums: Array.from({ length: MAX_N }, () => 42), k: MAX_N });
    t.push({ nums: Array.from({ length: MAX_N }, (_, i) => i), k: 1 });
    return t;
  },

  stress(g) {
    const n = g.int(1, 9);
    return { nums: g.ints(n, -5, 5), k: g.int(1, n) };
  },

  scale(g, n) {
    const m = Math.max(1, n);
    return { nums: g.ints(m, -V, V), k: Math.max(1, m >> 1) };
  },

  validate({ nums, k }) {
    const c = new Constraints().length(nums, 1, MAX_N, 'nums').intRange(k, 1, nums.length, 'k');
    for (const x of nums) c.intRange(x, -V, V, 'nums[i]');
    return c.result();
  },
});
