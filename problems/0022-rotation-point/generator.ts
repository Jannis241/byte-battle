import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { nums: number[] };

const MAX_N = 100_000;
const V = 1_000_000_000;

function rotated(g: Gen, n: number, lo: number, hi: number, k = g.int(0, n - 1)): Input {
  const sorted = g.distinctInts(n, lo, hi).sort((a, b) => a - b);
  return { nums: [...sorted.slice(k), ...sorted.slice(0, k)] };
}

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [
      { nums: [7] },
      { nums: [1, 2] },
      { nums: [2, 1] },
      { nums: [3, 1, 2] },
      { nums: [2, 3, 1] },
      { nums: [-V, V] },
      { nums: [V, -V] },
      { nums: [4, 5, 6, 7, 0, 1, 2] },
      { nums: [0, 1, 2, 4, 5, 6, 7] },
      { nums: [1, 2, 4, 5, 6, 7, 0] },
    ];
    for (let r = 0; r < 14; r++) t.push(rotated(g, g.int(1, 40), -60, 60));
    for (let r = 0; r < 4; r++) t.push(rotated(g, g.int(1000, 20_000), -V, V));
    const sortedBig = Array.from({ length: MAX_N }, (_, i) => 3 * i - 150_000);
    t.push({ nums: sortedBig });
    t.push({ nums: [...sortedBig.slice(1), sortedBig[0]!] });
    t.push(rotated(g, MAX_N, -V, V));
    return t;
  },

  stress(g) {
    return rotated(g, g.int(1, 10), -15, 15);
  },

  scale(g, n) {
    return rotated(g, Math.max(1, n), -V, V);
  },

  validate({ nums }) {
    const c = new Constraints().length(nums, 1, MAX_N, 'nums');
    for (const x of nums) c.intRange(x, -V, V, 'nums[i]');
    let drops = 0;
    for (let i = 1; i < nums.length; i++) {
      c.check(nums[i] !== nums[i - 1], 'all values must be different');
      if (nums[i]! < nums[i - 1]!) drops++;
    }
    c.check(drops === 0 || (drops === 1 && nums[nums.length - 1]! < nums[0]!), 'nums must be a rotated increasing array');
    return c.result();
  },
});
