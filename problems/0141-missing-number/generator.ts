import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { nums: number[] };

const MAX_N = 100_000;

function make(g: Gen, n: number, missing: number): Input {
  const nums = Array.from({ length: n + 1 }, (_, i) => i).filter((x) => x !== missing);
  return { nums: g.shuffle(nums) };
}

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [[0], [1], [1, 2], [0, 2], [2, 0], [1, 0], [4, 2, 3, 0]].map((nums) => ({ nums }));
    for (let r = 0; r < 12; r++) {
      const n = g.int(1, 12);
      t.push(make(g, n, g.int(0, n)));
    }
    for (let r = 0; r < 4; r++) {
      const n = g.int(1000, 20_000);
      t.push(make(g, n, g.int(0, n)));
    }
    t.push(make(g, MAX_N, MAX_N));
    t.push(make(g, MAX_N, 0));
    t.push(make(g, MAX_N, g.int(0, MAX_N)));
    t.push({ nums: Array.from({ length: MAX_N }, (_, i) => i) });
    return t;
  },

  stress(g) {
    const n = g.int(1, 10);
    return make(g, n, g.int(0, n));
  },

  scale(g, n) {
    const size = Math.max(1, Math.min(MAX_N, n));
    return make(g, size, size);
  },

  validate({ nums }) {
    const n = nums.length;
    const c = new Constraints().length(nums, 1, MAX_N, 'nums');
    for (const x of nums) c.intRange(x, 0, n, 'nums[i]');
    c.check(new Set(nums).size === n, 'values must be distinct');
    return c.result();
  },
});
