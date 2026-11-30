import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { nums: number[]; k: number };

const MAX_N = 100_000;
const V = 10_000;

function make(g: Gen, n: number, lo: number, hi: number, k = g.int(1, n)): Input {
  return { nums: g.ints(n, lo, hi), k };
}

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [
      { nums: [1], k: 1 },
      { nums: [1, -1], k: 1 },
      { nums: [1, -1], k: 2 },
      { nums: [7, 2, 4], k: 2 },
      { nums: [1, 3, 1, 2, 0, 5], k: 3 },
      { nums: [-V, V, -V, V], k: 3 },
    ];
    for (let r = 0; r < 12; r++) t.push(make(g, g.int(1, 30), -9, 9));
    for (let r = 0; r < 4; r++) t.push(make(g, g.int(1000, 20_000), -V, V));
    t.push(make(g, MAX_N, -V, V, MAX_N / 2));
    t.push({ nums: Array.from({ length: MAX_N }, (_, i) => V - (i % (2 * V))), k: 40_000 });
    t.push(make(g, MAX_N, -V, V, 1));
    t.push(make(g, MAX_N, -V, V, MAX_N));
    return t;
  },

  stress(g) {
    return make(g, g.int(1, 10), -5, 5);
  },

  scale(g, n) {
    const len = Math.max(1, Math.min(MAX_N, n));
    return make(g, len, -V, V, Math.max(1, Math.floor(len / 3)));
  },

  validate({ nums, k }) {
    const c = new Constraints().length(nums, 1, MAX_N, 'nums').intRange(k, 1, nums.length, 'k');
    for (const x of nums) c.intRange(x, -V, V, 'nums[i]');
    return c.result();
  },
});
