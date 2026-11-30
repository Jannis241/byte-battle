import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { nums: number[] };

const MAX_N = 100_000;
const V = 1_000_000_000;

/** Distinct values, then (maybe) one repeat placed far apart. */
function make(g: Gen, n: number, repeat: boolean, lo = -V, hi = V): Input {
  const nums = g.distinctInts(n, lo, hi);
  if (repeat && n >= 2) nums[g.int(0, n - 1)] = nums[g.int(0, n - 1)]!;
  if (repeat && n >= 2 && new Set(nums).size === n) nums[n - 1] = nums[0]!;
  return { nums };
}

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [
      { nums: [1] },
      { nums: [1, 1] },
      { nums: [1, 2] },
      { nums: [V, -V] },
      { nums: [-V, -V] },
      { nums: [0, 0, 0] },
      { nums: [1, 2, 3, 4, 5, 1] },
    ];
    for (let r = 0; r < 12; r++) t.push(make(g, g.int(2, 30), g.bool(), -40, 40));
    for (let r = 0; r < 4; r++) t.push(make(g, g.int(1000, 20_000), g.bool()));
    t.push(make(g, MAX_N, false));
    t.push(make(g, MAX_N, true));
    t.push({ nums: [...Array.from({ length: MAX_N - 1 }, (_, i) => i), 0] });
    return t;
  },

  stress(g) {
    return make(g, g.int(1, 8), g.bool(), -5, 5);
  },

  scale(g, n) {
    return make(g, Math.max(1, Math.min(MAX_N, n)), false);
  },

  validate({ nums }) {
    const c = new Constraints().length(nums, 1, MAX_N, 'nums');
    for (const x of nums) c.intRange(x, -V, V, 'nums[i]');
    return c.result();
  },
});
