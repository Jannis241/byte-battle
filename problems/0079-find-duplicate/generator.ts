import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { nums: number[] };

const MAX_N = 100_000;

/** 1..n once each plus extra copies of one value replacing some others. */
function make(g: Gen, n: number, copies = g.int(2, 3)): Input {
  const dup = g.int(1, n);
  const nums = [...Array.from({ length: n }, (_, i) => i + 1), dup];
  // replace (copies - 2) other values by dup as well
  const others = g.shuffle(nums.map((v, i) => ({ v, i })).filter((x) => x.v !== dup)).slice(0, Math.max(0, Math.min(n - 1, copies - 2)));
  for (const o of others) nums[o.i] = dup;
  return { nums: g.shuffle(nums) };
}

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [
      { nums: [1, 1] },
      { nums: [2, 2, 2] },
      { nums: [1, 2, 2] },
      { nums: [2, 1, 1] },
      { nums: [1, 4, 4, 2, 4] },
      { nums: [2, 5, 9, 6, 9, 3, 8, 9, 7, 1] },
    ];
    for (let r = 0; r < 12; r++) t.push(make(g, g.int(1, 25)));
    for (let r = 0; r < 4; r++) t.push(make(g, g.int(1000, 20_000), g.int(2, 50)));
    t.push(make(g, MAX_N, 2));
    t.push(make(g, MAX_N, MAX_N / 2));
    t.push({ nums: [...Array.from({ length: MAX_N }, (_, i) => i + 1), MAX_N] });
    return t;
  },

  stress(g) {
    return make(g, g.int(1, 8), g.int(2, 4));
  },

  scale(g, n) {
    return make(g, Math.max(1, Math.min(MAX_N, n)), 2);
  },

  validate({ nums }) {
    const n = nums.length - 1;
    const c = new Constraints().length(nums, 2, MAX_N + 1, 'nums');
    for (const x of nums) c.intRange(x, 1, n, 'nums[i]');
    const count = new Map<number, number>();
    for (const x of nums) count.set(x, (count.get(x) ?? 0) + 1);
    c.check([...count.values()].filter((k) => k > 1).length === 1, 'exactly one value must repeat');
    return c.result();
  },
});
