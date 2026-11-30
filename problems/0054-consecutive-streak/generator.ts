import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { nums: number[] };

const MAX_N = 100_000;
const V = 1_000_000_000;

/** Some streaks of random lengths in random places, shuffled, with duplicates. */
function streaks(g: Gen, n: number, spread: number): Input {
  const nums: number[] = [];
  while (nums.length < n) {
    const start = g.int(-spread, spread);
    const len = Math.min(n - nums.length, g.int(1, Math.max(1, Math.floor(n / 4))));
    for (let i = 0; i < len && start + i <= V; i++) nums.push(start + i);
    if (g.bool(0.3) && nums.length < n) nums.push(nums[g.int(0, nums.length - 1)]!);
  }
  return { nums: g.shuffle(nums).slice(0, n) };
}

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [
      { nums: [] },
      { nums: [7] },
      { nums: [1, 1, 1] },
      { nums: [1, 3, 5] },
      { nums: [2, 1] },
      { nums: [-V, V] },
      { nums: [V - 1, V, -V, -V + 1, -V + 2] },
      { nums: [9, 1, 4, 7, 3, -1, 0, 5, 8, -1, 6] },
    ];
    for (let r = 0; r < 12; r++) t.push(streaks(g, g.int(1, 30), 40));
    for (let r = 0; r < 4; r++) t.push(streaks(g, g.int(1000, 20_000), 1_000_000));
    t.push({ nums: g.shuffle(Array.from({ length: MAX_N }, (_, i) => i - 50_000)) });
    t.push({ nums: Array.from({ length: MAX_N }, (_, i) => 2 * i) });
    t.push(streaks(g, MAX_N, V - MAX_N));
    return t;
  },

  stress(g) {
    return { nums: g.ints(g.int(0, 10), -6, 6) };
  },

  scale(g, n) {
    return streaks(g, Math.max(1, Math.min(MAX_N, n)), 10_000_000);
  },

  validate({ nums }) {
    const c = new Constraints().length(nums, 0, MAX_N, 'nums');
    for (const x of nums) c.intRange(x, -V, V, 'nums[i]');
    return c.result();
  },
});
