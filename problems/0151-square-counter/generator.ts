import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { ops: string[]; args: number[][][] };

const MAX_CALLS = 3000;
const MAX_C = 1000;

/** Points on a small lattice (so squares are common), with a share of count calls. */
function make(g: Gen, calls: number, lattice: number[], countShare: number): Input {
  const ops = ['SquareCounter'];
  const args: number[][][] = [[]];
  for (let i = 0; i < calls; i++) {
    ops.push(g.bool(countShare) ? 'count' : 'add');
    args.push([[g.pick(lattice), g.pick(lattice)]]);
  }
  return { ops, args };
}

function range(lo: number, hi: number, step: number): number[] {
  const out: number[] = [];
  for (let v = lo; v <= hi; v += step) out.push(v);
  return out;
}

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [
      { ops: ['SquareCounter', 'count'], args: [[], [[0, 0]]] },
      { ops: ['SquareCounter', 'add', 'count'], args: [[], [[5, 5]], [[5, 5]]] },
      { ops: ['SquareCounter', 'add', 'add', 'add', 'count'], args: [[], [[0, 0]], [[0, 2]], [[2, 0]], [[2, 2]]] },
      { ops: ['SquareCounter', 'add', 'add', 'add', 'count'], args: [[], [[0, 0]], [[0, 2]], [[3, 0]], [[3, 2]]] },
      { ops: ['SquareCounter', 'add', 'add', 'add', 'add', 'count'], args: [[], [[1000, 1000]], [[0, 1000]], [[1000, 0]], [[1000, 0]], [[0, 0]]] },
    ];
    for (let r = 0; r < 12; r++) t.push(make(g, g.int(5, 40), [0, 1, 2, 3], 0.3));
    for (let r = 0; r < 4; r++) t.push(make(g, g.int(500, 2000), range(0, 1000, g.pick([50, 100, 250])), 0.2));
    // many copies of few points
    t.push(make(g, MAX_CALLS, [10, 20], 0.05));
    // many distinct points, then many counts
    const wide = make(g, MAX_CALLS / 2, range(0, 1000, 20), 0);
    const counts = make(g, MAX_CALLS / 2 - 1, range(0, 1000, 20), 1);
    t.push({ ops: [...wide.ops, ...counts.ops.slice(1)], args: [...wide.args, ...counts.args.slice(1)] });
    t.push(make(g, MAX_CALLS, range(0, 1000, 1), 0.3));
    return t;
  },

  stress(g) {
    return make(g, g.int(1, 25), [0, 1, 2], 0.35);
  },

  scale(g, n) {
    return make(g, Math.max(1, Math.min(MAX_CALLS, n)), range(0, 1000, 25), 0.3);
  },

  validate({ ops, args }) {
    const c = new Constraints().check(ops[0] === 'SquareCounter' && args[0]!.length === 0, 'the first call creates the SquareCounter');
    c.check(ops.length - 1 <= MAX_CALLS, `at most ${MAX_CALLS} calls`);
    for (let i = 1; i < ops.length; i++) {
      c.check(ops[i] === 'add' || ops[i] === 'count', 'only add and count calls');
      const p = args[i]![0]!;
      c.check(p.length === 2, 'points are [x, y]');
      c.intRange(p[0]!, 0, MAX_C, 'x').intRange(p[1]!, 0, MAX_C, 'y');
    }
    return c.result();
  },
});
