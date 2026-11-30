import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { nums: number[] };

const MAX_N = 20_000;
const LIMIT = 2 ** 31 - 1;

/** Values in -10..10 such that the product of every zero-free stretch stays within 32 bits. */
function make(g: Gen, n: number, pZero: number, pBig: number): Input {
  const nums: number[] = [];
  let product = 1; // |product| of the current zero-free stretch
  for (let i = 0; i < n; i++) {
    let x: number;
    if (g.bool(pZero)) x = 0;
    else if (g.bool(pBig)) x = g.int(2, 10) * (g.bool() ? 1 : -1);
    else x = g.bool() ? 1 : -1;
    if (x !== 0 && product * Math.abs(x) > LIMIT) x = g.bool() ? 1 : -1;
    product = x === 0 ? 1 : product * Math.abs(x);
    nums.push(x);
  }
  return { nums };
}

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [[0], [-3], [5], [-2, -3], [0, 2], [-2, 0, -1], [2, -5, -2, -4, 3], [-1, -1, -1], [10, 10, 10, 10, 10, 10, 10, 10, 10]].map((nums) => ({ nums }));
    for (let r = 0; r < 10; r++) t.push(make(g, g.int(1, 20), 0.15, 0.5));
    for (let r = 0; r < 4; r++) t.push(make(g, g.int(1000, 10_000), 0.01, 0.1));
    t.push(make(g, MAX_N, 0, 0.002));
    t.push(make(g, MAX_N, 0.001, 0.05));
    t.push({ nums: Array.from({ length: MAX_N }, () => -1) });
    return t;
  },

  stress(g) {
    return make(g, g.int(1, 10), 0.15, 0.5);
  },

  scale(g, n) {
    return make(g, Math.max(1, Math.min(MAX_N, n)), 0, 0.002);
  },

  validate({ nums }) {
    const c = new Constraints().length(nums, 1, MAX_N, 'nums');
    for (const x of nums) c.intRange(x, -10, 10, 'nums[i]');
    let product = 1;
    let ok = true;
    for (const x of nums) {
      product = x === 0 ? 1 : product * Math.abs(x);
      if (product > LIMIT) ok = false;
    }
    c.check(ok, 'every subarray product must fit in a 32-bit signed integer');
    return c.result();
  },
});
