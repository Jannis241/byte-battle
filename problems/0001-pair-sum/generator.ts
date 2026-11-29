import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { nums: number[]; target: number };

const V = 1_000_000_000;
const MAX_N = 100_000;

/**
 * Array of length n with values in [lo, hi] that contains exactly one pair summing to target.
 * A value v is only added when its partner target - v has not been used yet, so no
 * second pair can form. `at` fixes the answer positions (default: random).
 */
function build(g: Gen, n: number, lo: number, hi: number, at?: [number, number]): Input {
  const target = g.int(Math.max(2 * lo, -V), Math.min(2 * hi, V));
  let a: number;
  do a = g.int(lo, hi);
  while (target - a < lo || target - a > hi);
  const b = target - a;
  const used = new Set<number>([a, b]);
  const others: number[] = [];
  while (others.length < n - 2) {
    const v = g.int(lo, hi);
    if (used.has(target - v)) continue;
    others.push(v);
    used.add(v);
  }
  let [i, j] = at ?? [0, 0];
  if (!at) {
    i = g.int(0, n - 2);
    j = g.int(i + 1, n - 1);
  }
  const nums: number[] = [];
  let k = 0;
  for (let p = 0; p < n; p++) {
    if (p === i) nums.push(g.bool() ? a : b);
    else if (p === j) nums.push(nums[i] === a ? b : a);
    else nums.push(others[k++]!);
  }
  return { nums, target };
}

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [
      { nums: [1, 2], target: 3 },
      { nums: [5, 5, 3], target: 10 },
      { nums: [0, 4, 0], target: 0 },
      { nums: [1_000_000_000, -1_000_000_000, 5], target: 0 },
      { nums: [1_000_000_000, 0], target: 1_000_000_000 },
      { nums: [-1_000_000_000, -7, -1], target: -8 },
      { nums: [2, 8, 11, 6, -4], target: 2 },
      build(g, 10, -20, 20, [0, 9]),
      build(g, 10, -20, 20, [8, 9]),
    ];
    for (let r = 0; r < 12; r++) t.push(build(g, g.int(3, 30), -50, 50));
    for (let r = 0; r < 8; r++) t.push(build(g, g.int(50, 2000), -V, V));
    t.push(build(g, 5000, -3, 3));
    t.push(build(g, MAX_N, -V, V, [MAX_N - 2, MAX_N - 1]));
    t.push(build(g, MAX_N, -100_000, 100_000, [g.int(0, 1000), MAX_N - 1]));
    return t;
  },

  stress(g) {
    return build(g, g.int(2, 8), -10, 10);
  },

  scale(g, n) {
    return build(g, Math.max(2, n), -V, V, [Math.max(0, n - 2), Math.max(1, n - 1)]);
  },

  validate({ nums, target }) {
    const c = new Constraints().length(nums, 2, MAX_N, 'nums').intRange(target, -V, V, 'target');
    for (const x of nums) c.intRange(x, -V, V, 'nums[i]');
    const count = new Map<number, number>();
    let pairs = 0;
    for (const x of nums) {
      pairs += count.get(target - x) ?? 0;
      count.set(x, (count.get(x) ?? 0) + 1);
    }
    c.check(pairs === 1, `exactly one pair must add up to target (found ${pairs})`);
    return c.result();
  },
});
