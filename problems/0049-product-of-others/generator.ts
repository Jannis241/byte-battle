import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { nums: number[] };

const MAX_N = 100_000;
const LIMIT = 2 ** 31 - 1;

/** Mostly ±1 with a few larger factors, so that every prefix and suffix product stays in 32 bits. */
function make(g: Gen, n: number, zeros: number): number[] {
  const nums: number[] = g.array(n, () => (g.bool() ? 1 : -1));
  let budget = LIMIT;
  for (let tries = 0; tries < 40; tries++) {
    const f = g.int(2, 30);
    if (budget / f < 1) break;
    budget = Math.floor(budget / f);
    nums[g.int(0, n - 1)] = g.bool() ? f : -f;
  }
  for (let z = 0; z < zeros; z++) nums[g.int(0, n - 1)] = 0;
  return nums;
}

function fits(nums: number[]): boolean {
  // |prefix| and |suffix| products are bounded by the product of all non-zero absolute values
  let p = 1;
  for (const x of nums) if (x !== 0) p *= Math.abs(x);
  return p <= LIMIT;
}

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [
      { nums: [1, 1] },
      { nums: [0, 0] },
      { nums: [0, 5] },
      { nums: [-30, 30] },
      { nums: [1, 2, 3, 4] },
      { nums: [-1, 1, 0, -3, 3] },
      { nums: [2, 0, 3, 0, 4] },
      { nums: [-2, -2, -2, -2, -2] },
    ];
    for (let r = 0; r < 12; r++) t.push({ nums: make(g, g.int(2, 20), g.int(0, 2)) });
    for (let r = 0; r < 4; r++) t.push({ nums: make(g, g.int(1000, 20_000), g.int(0, 1)) });
    t.push({ nums: make(g, MAX_N, 0) });
    t.push({ nums: make(g, MAX_N, 1) });
    t.push({ nums: Array.from({ length: MAX_N }, (_, i) => (i === 0 ? 30 : i === MAX_N - 1 ? -30 : 1)) });
    return t.filter((x) => fits(x.nums));
  },

  stress(g) {
    return { nums: make(g, g.int(2, 8), g.int(0, 2)) };
  },

  scale(g, n) {
    return { nums: make(g, Math.max(2, Math.min(MAX_N, n)), 0) };
  },

  validate({ nums }) {
    const c = new Constraints().length(nums, 2, MAX_N, 'nums');
    for (const x of nums) c.intRange(x, -30, 30, 'nums[i]');
    c.check(fits(nums), 'prefix and suffix products must fit into 32 bits');
    return c.result();
  },
});
