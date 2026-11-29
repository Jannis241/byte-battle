import { Constraints, defineGenerator } from '../../src/core/gen';

type Input = { nums: number[]; k: number };

const V = 1_000_000_000;
const MAX_N = 100_000;

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [
      { nums: [7], k: 1 },
      { nums: [-3], k: 1 },
      { nums: [4, -1, 2], k: 3 },
      { nums: [-1, -2, -3, -4], k: 1 },
      { nums: [-V, -V, -V, -V], k: 2 },
      { nums: [V, -V, V, -V, V], k: 2 },
      { nums: [0, 0, 0, 5, 0], k: 2 },
    ];
    for (let r = 0; r < 10; r++) {
      const n = g.int(2, 40);
      t.push({ nums: g.ints(n, -100, 100), k: g.int(1, n) });
    }
    for (let r = 0; r < 4; r++) {
      const n = g.int(500, 5000);
      t.push({ nums: g.ints(n, -V, V), k: g.int(1, n) });
    }
    t.push({ nums: Array.from({ length: 2000 }, () => V), k: 2000 });
    t.push({ nums: g.ints(MAX_N, -V, V), k: MAX_N / 2 });
    t.push({ nums: g.ints(MAX_N, -1000, 1000), k: g.int(MAX_N / 4, MAX_N / 2) });
    return t;
  },

  stress(g) {
    const n = g.int(1, 8);
    return { nums: g.ints(n, -10, 10), k: g.int(1, n) };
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
