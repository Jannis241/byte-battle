import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { nums: number[]; target: number };

const MAX_N = 100_000;
const V = 1_000_000_000;

/** Number of index pairs i < j with nums[i] + nums[j] == target. */
function pairs(nums: number[], target: number): number {
  let count = 0;
  const freq = new Map<number, number>();
  for (const x of nums) {
    count += freq.get(target - x) ?? 0;
    freq.set(x, (freq.get(x) ?? 0) + 1);
  }
  return count;
}

/** Sorted values with exactly one pair adding up to the target (retries until unique). */
function make(g: Gen, n: number, lo: number, hi: number): Input {
  for (;;) {
    const nums = g.distinctInts(n, lo, hi).sort((a, b) => a - b);
    const i = g.int(0, n - 2);
    const j = g.int(i + 1, n - 1);
    const target = nums[i]! + nums[j]!;
    if (target >= -V && target <= V && pairs(nums, target) === 1) return { nums, target };
  }
}

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [
      { nums: [1, 2], target: 3 },
      { nums: [-V, V], target: 0 },
      { nums: [5, 5], target: 10 },
      { nums: [-3, -1, 4, 9], target: 3 },
      { nums: [0, 1, 2, 3, 100], target: 103 },
    ];
    for (let r = 0; r < 12; r++) t.push(make(g, g.int(2, 25), -60, 60));
    for (let r = 0; r < 4; r++) t.push(make(g, g.int(1000, 20_000), -V / 2, V / 2));
    t.push(make(g, MAX_N, -V / 2, V / 2));
    t.push({ nums: Array.from({ length: MAX_N }, (_, i) => 2 * i), target: 2 * (MAX_N - 2) + 2 * (MAX_N - 1) });
    t.push({ nums: Array.from({ length: MAX_N }, (_, i) => 2 * i), target: 2 }); // 0 + 2 at the very start
    return t.filter((x) => pairs(x.nums, x.target) === 1);
  },

  stress(g) {
    return make(g, g.int(2, 9), -10, 10);
  },

  scale(g, n) {
    return make(g, Math.max(2, Math.min(MAX_N, n)), -V / 2, V / 2);
  },

  validate({ nums, target }) {
    const c = new Constraints().length(nums, 2, MAX_N, 'nums').intRange(target, -V, V, 'target');
    for (const x of nums) c.intRange(x, -V, V, 'nums[i]');
    for (let i = 1; i < nums.length; i++) c.check(nums[i - 1]! <= nums[i]!, 'nums must be sorted');
    c.check(pairs(nums, target) === 1, 'exactly one pair must add up to target');
    return c.result();
  },
});
