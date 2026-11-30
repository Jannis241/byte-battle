import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { nums: number[] };

const MAX_N = 100_000;
const MIN = -(2 ** 31);
const MAX = 2 ** 31 - 1;

function make(g: Gen, n: number, zeroShare: number, lo = -1000, hi = 1000): Input {
  return { nums: g.array(n, () => (g.bool(zeroShare) ? 0 : g.int(lo, hi) || 1)) };
}

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [
      { nums: [0] },
      { nums: [5] },
      { nums: [0, 0] },
      { nums: [1, 0] },
      { nums: [0, 1] },
      { nums: [MIN, 0, MAX] },
      { nums: [1, 2, 3] },
    ];
    for (let r = 0; r < 12; r++) t.push(make(g, g.int(1, 30), g.pick([0.2, 0.5, 0.8]), -9, 9));
    for (let r = 0; r < 4; r++) t.push(make(g, g.int(1000, 20_000), 0.4));
    t.push({ nums: [...Array.from({ length: MAX_N / 2 }, () => 0), ...Array.from({ length: MAX_N / 2 }, (_, i) => i + 1)] });
    t.push(make(g, MAX_N, 0.5));
    t.push(make(g, MAX_N, 0.01, MIN, MAX));
    return t;
  },

  stress(g) {
    return make(g, g.int(1, 10), 0.4, -5, 5);
  },

  scale(g, n) {
    return make(g, Math.max(1, Math.min(MAX_N, n)), 0.5);
  },

  validate({ nums }) {
    const c = new Constraints().length(nums, 1, MAX_N, 'nums');
    for (const x of nums) c.intRange(x, MIN, MAX, 'nums[i]');
    return c.result();
  },
});
