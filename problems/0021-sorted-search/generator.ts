import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { nums: number[]; target: number };

const MAX_N = 100_000;
const V = 1_000_000_000;

function sorted(g: Gen, n: number, lo: number, hi: number): number[] {
  return g.distinctInts(n, lo, hi).sort((a, b) => a - b);
}

/** A value inside the range of nums that is not in nums. */
function missing(nums: number[]): number {
  for (let i = 0; i + 1 < nums.length; i++) if (nums[i + 1]! - nums[i]! > 1) return nums[i]! + 1;
  return nums[0]! > -V ? nums[0]! - 1 : nums[nums.length - 1]! + 1;
}

/** Half of the time a value from the array, otherwise one that is (very likely) missing. */
function withTarget(g: Gen, nums: number[], lo: number, hi: number): Input {
  return { nums, target: g.bool() ? g.pick(nums) : g.int(lo, hi) };
}

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [
      { nums: [5], target: 5 },
      { nums: [5], target: 4 },
      { nums: [5], target: 6 },
      { nums: [1, 2], target: 1 },
      { nums: [1, 2], target: 2 },
      { nums: [1, 3], target: 2 },
      { nums: [-V, V], target: -V },
      { nums: [-V, V], target: V },
      { nums: [-V, 0, V], target: 1 },
      { nums: [-9, -5, -3, -1], target: -5 },
      { nums: [2, 4, 6, 8, 10, 12, 14], target: 15 },
      { nums: [2, 4, 6, 8, 10, 12, 14], target: 1 },
    ];
    for (let r = 0; r < 12; r++) t.push(withTarget(g, sorted(g, g.int(1, 40), -50, 50), -55, 55));
    for (let r = 0; r < 4; r++) t.push(withTarget(g, sorted(g, g.int(1000, 20_000), -V, V), -V, V));
    const big = sorted(g, MAX_N, -V, V);
    t.push({ nums: big, target: big[g.int(0, MAX_N - 1)]! });
    t.push({ nums: big, target: missing(big) });
    t.push({ nums: Array.from({ length: MAX_N }, (_, i) => 2 * i), target: 2 * MAX_N - 2 });
    t.push({ nums: Array.from({ length: MAX_N }, (_, i) => 2 * i), target: 2 * MAX_N - 3 });
    return t;
  },

  stress(g) {
    return withTarget(g, sorted(g, g.int(1, 10), -20, 20), -22, 22);
  },

  scale(g, n) {
    const nums = sorted(g, Math.max(1, n), -V, V);
    return { nums, target: g.pick(nums) };
  },

  validate({ nums, target }) {
    const c = new Constraints().length(nums, 1, MAX_N, 'nums').intRange(target, -V, V, 'target');
    for (const x of nums) c.intRange(x, -V, V, 'nums[i]');
    for (let i = 1; i < nums.length; i++) c.check(nums[i - 1]! < nums[i]!, 'nums must be strictly increasing');
    return c.result();
  },
});
