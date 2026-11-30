import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { nums: number[]; k: number };

const MAX_N = 100_000;
const V = 1000;
const K = 100_000_000;

/** k chosen as the sum of a real range most of the time, so that answers are not all 0. */
function withK(g: Gen, nums: number[]): Input {
  if (g.bool(0.8)) {
    const l = g.int(0, nums.length - 1);
    const r = g.int(l, Math.min(nums.length - 1, l + g.int(0, 50)));
    let s = 0;
    for (let i = l; i <= r; i++) s += nums[i]!;
    return { nums, k: s };
  }
  return { nums, k: g.int(-30, 30) };
}

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [
      { nums: [1], k: 1 },
      { nums: [1], k: 0 },
      { nums: [-1], k: -1 },
      { nums: [0], k: 0 },
      { nums: [1, 1, 1], k: 2 },
      { nums: [1, -1, 1, -1], k: 0 },
      { nums: [3, 4, 7, 2, -3, 1, 4, 2], k: 7 },
      { nums: [V, V, V], k: 3 * V },
      { nums: [-V, -V], k: -2 * V },
      { nums: [1, 2, 3], k: K },
    ];
    for (let r = 0; r < 12; r++) t.push(withK(g, g.ints(g.int(1, 40), -5, 5)));
    for (let r = 0; r < 4; r++) t.push(withK(g, g.ints(g.int(1000, 20_000), -V, V)));
    t.push({ nums: Array.from({ length: MAX_N }, () => 0), k: 0 });
    t.push({ nums: Array.from({ length: MAX_N }, (_, i) => (i % 2 ? -1 : 1)), k: 0 });
    t.push({ nums: Array.from({ length: MAX_N }, () => V), k: V * 500 });
    t.push(withK(g, g.ints(MAX_N, -3, 3)));
    t.push(withK(g, g.ints(MAX_N, -V, V)));
    return t;
  },

  stress(g) {
    return withK(g, g.ints(g.int(1, 10), -3, 3));
  },

  scale(g, n) {
    return withK(g, g.ints(Math.max(1, n), -2, 2));
  },

  validate({ nums, k }) {
    const c = new Constraints().length(nums, 1, MAX_N, 'nums').intRange(k, -K, K, 'k');
    for (const x of nums) c.intRange(x, -V, V, 'nums[i]');
    return c.result();
  },
});
