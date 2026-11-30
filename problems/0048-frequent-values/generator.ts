import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { nums: number[]; k: number };

const MAX_N = 100_000;
const V = 10_000;

/** Values with chosen counts; k is placed at a gap between two different counts. */
function make(g: Gen, distinct: number, maxCount: number, total: number, lo = -V, hi = V): Input {
  const values = g.distinctInts(Math.min(distinct, hi - lo + 1), lo, hi);
  let counts = values.map(() => g.int(1, maxCount));
  const sum = counts.reduce((a, b) => a + b, 0);
  if (sum > total) counts = counts.map((c) => Math.max(1, Math.floor((c * total) / sum)));
  const nums = g.shuffle(values.flatMap((v, i) => Array.from({ length: counts[i]! }, () => v))).slice(0, MAX_N);
  // recount after the cut and find k with a strict gap
  const count = new Map<number, number>();
  for (const x of nums) count.set(x, (count.get(x) ?? 0) + 1);
  const sorted = [...count.values()].sort((a, b) => b - a);
  const gaps = sorted.map((c, i) => i + 1).filter((k) => k === sorted.length || sorted[k - 1]! > sorted[k]!);
  return { nums, k: g.pick(gaps) };
}

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [
      { nums: [1], k: 1 },
      { nums: [1, 2], k: 2 },
      { nums: [3, 3, 1], k: 1 },
      { nums: [V, V, -V], k: 1 },
      { nums: [5, 5, 5, 6, 6, 7], k: 2 },
      { nums: [1, 2, 3, 4], k: 4 },
    ];
    for (let r = 0; r < 12; r++) t.push(make(g, g.int(1, 10), 6, 60, -20, 20));
    for (let r = 0; r < 4; r++) t.push(make(g, g.int(100, 2000), 50, 20_000));
    t.push(make(g, 2 * V + 1, 8, MAX_N));
    t.push(make(g, 1000, 200, MAX_N));
    t.push({ nums: Array.from({ length: MAX_N }, (_, i) => (i < 99_999 ? (i % 20_001) - V : V)), k: 19_996 });
    return t;
  },

  stress(g) {
    return make(g, g.int(1, 5), 4, 15, -5, 5);
  },

  scale(g, n) {
    return make(g, Math.max(1, Math.min(2 * V + 1, Math.floor(n / 5))), 9, Math.max(1, Math.min(MAX_N, n)));
  },

  validate({ nums, k }) {
    const c = new Constraints().length(nums, 1, MAX_N, 'nums');
    for (const x of nums) c.intRange(x, -V, V, 'nums[i]');
    const count = new Map<number, number>();
    for (const x of nums) count.set(x, (count.get(x) ?? 0) + 1);
    c.intRange(k, 1, count.size, 'k');
    const sorted = [...count.values()].sort((a, b) => b - a);
    c.check(k === sorted.length || sorted[k - 1]! > sorted[k]!, 'the answer must be unique');
    return c.result();
  },
});
