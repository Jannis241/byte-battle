import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { ops: string[]; args: (number | number[])[][] };

const MAX = 50_000;
const V = 10_000;

function make(g: Gen, k: number, start: number, adds: number, lo = -V, hi = V): Input {
  const nums = g.ints(start, lo, hi);
  // add must always see at least k values: the first add needs start + 1 >= k
  const ops = ['KthLargest'];
  const args: (number | number[])[][] = [[k, nums]];
  for (let i = 0; i < adds; i++) {
    ops.push('add');
    args.push([g.int(lo, hi)]);
  }
  return { ops, args };
}

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [
      { ops: ['KthLargest', 'add'], args: [[1, []], [5]] },
      { ops: ['KthLargest', 'add', 'add'], args: [[2, [1]], [1], [1]] },
      { ops: ['KthLargest', 'add', 'add', 'add'], args: [[3, [V, -V]], [0], [V], [-V]] },
      { ops: ['KthLargest', 'add', 'add'], args: [[1, [-V, -V]], [-V], [V]] },
    ];
    for (let r = 0; r < 12; r++) {
      const k = g.int(1, 5);
      t.push(make(g, k, g.int(k - 1, 8), g.int(1, 15), -9, 9));
    }
    for (let r = 0; r < 4; r++) {
      const k = g.int(1, 500);
      t.push(make(g, k, g.int(k - 1, 2000), g.int(1000, 5000)));
    }
    t.push(make(g, 1, MAX, MAX));
    t.push(make(g, MAX / 2, MAX, MAX / 5));
    t.push(make(g, MAX, MAX - 1, 1000));
    return t;
  },

  stress(g) {
    const k = g.int(1, 4);
    return make(g, k, g.int(k - 1, 6), g.int(1, 8), -5, 5);
  },

  scale(g, n) {
    const size = Math.max(2, Math.min(MAX, n));
    return make(g, Math.max(1, Math.floor(size / 10)), size, size);
  },

  validate({ ops, args }) {
    const [k, nums] = args[0] as [number, number[]];
    const c = new Constraints().intRange(k, 1, MAX, 'k').length(nums, 0, MAX, 'nums');
    for (const v of nums) c.intRange(v, -V, V, 'nums[i]');
    c.check(ops.length - 1 <= MAX, `at most ${MAX} calls to add`);
    for (let i = 1; i < args.length; i++) c.intRange(args[i]![0] as number, -V, V, 'val');
    c.check(ops.length === 1 || nums.length + 1 >= k, 'the stream must hold at least k values when add returns');
    return c.result();
  },
});
