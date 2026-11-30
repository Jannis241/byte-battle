import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { nums: number[] };

const MAX_N = 99_999;
const V = 1_000_000_000;

function puzzle(g: Gen, pairs: number, lo: number, hi: number): Input {
  const values = g.distinctInts(Math.min(pairs + 1, hi - lo + 1), lo, hi);
  const lonely = values[0]!;
  const rest = values.slice(1);
  return { nums: g.shuffle([lonely, ...rest, ...rest]) };
}

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [
      { nums: [0] },
      { nums: [V] },
      { nums: [-V] },
      { nums: [1, 2, 1] },
      { nums: [2, 1, 1] },
      { nums: [1, 1, 2] },
      { nums: [-1, 0, -1] },
      { nums: [V, -V, V] },
      { nums: [3, 3, 7, 7, 0] },
    ];
    for (let r = 0; r < 12; r++) t.push(puzzle(g, g.int(0, 15), -20, 20));
    for (let r = 0; r < 4; r++) t.push(puzzle(g, g.int(500, 5000), -V, V));
    t.push(puzzle(g, (MAX_N - 1) / 2, -V, V));
    t.push(puzzle(g, (MAX_N - 1) / 2, -60_000, 60_000));
    return t;
  },

  stress(g) {
    return puzzle(g, g.int(0, 5), -8, 8);
  },

  scale(g, n) {
    return puzzle(g, Math.max(0, Math.floor(n / 2)), -V, V);
  },

  validate({ nums }) {
    const c = new Constraints().length(nums, 1, MAX_N, 'nums');
    for (const x of nums) c.intRange(x, -V, V, 'nums[i]');
    const count = new Map<number, number>();
    for (const x of nums) count.set(x, (count.get(x) ?? 0) + 1);
    let singles = 0;
    for (const k of count.values()) {
      c.check(k === 1 || k === 2, 'every value must occur once or twice');
      if (k === 1) singles++;
    }
    c.check(singles === 1, 'exactly one value must occur once');
    return c.result();
  },
});
