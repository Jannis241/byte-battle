import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { nums: number[]; target: number };

const MAX_N = 100_000;
const V = 1_000_000_000;

function make(g: Gen, n: number, lo: number, hi: number): Input {
  const nums = g.distinctInts(n, lo, hi).sort((a, b) => a - b);
  return { nums, target: g.bool() ? g.pick(nums) : g.int(lo, hi) };
}

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [
      { nums: [5], target: 5 },
      { nums: [5], target: 4 },
      { nums: [5], target: 6 },
      { nums: [1, 3], target: 2 },
      { nums: [-V, V], target: 0 },
      { nums: [-V, V], target: V },
      { nums: [1, 3, 5, 6], target: 0 },
    ];
    for (let r = 0; r < 12; r++) t.push(make(g, g.int(1, 30), -40, 40));
    for (let r = 0; r < 4; r++) t.push(make(g, g.int(1000, 20_000), -V, V));
    const big = Array.from({ length: MAX_N }, (_, i) => 10 * i);
    t.push({ nums: big, target: -1 });
    t.push({ nums: big, target: 10 * MAX_N });
    t.push({ nums: big, target: 10 * 54_321 + 5 });
    return t;
  },

  stress(g) {
    return make(g, g.int(1, 10), -12, 12);
  },

  scale(g, n) {
    return make(g, Math.max(1, Math.min(MAX_N, n)), -V, V);
  },

  validate({ nums, target }) {
    const c = new Constraints().length(nums, 1, MAX_N, 'nums').intRange(target, -V, V, 'target');
    for (const x of nums) c.intRange(x, -V, V, 'nums[i]');
    for (let i = 1; i < nums.length; i++) c.check(nums[i - 1]! < nums[i]!, 'nums must be strictly increasing');
    return c.result();
  },
});
