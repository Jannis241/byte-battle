import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { ops: string[]; args: number[][] };

const V = 100_000;
const MAX_CALLS = 50_000;

function sequence(g: Gen, calls: number, lo: number, hi: number, medianShare = 0.4): Input {
  const ops = ['RunningMedian'];
  const args: number[][] = [[]];
  let added = 0;
  for (let i = 0; i < calls; i++) {
    if (added > 0 && g.bool(medianShare)) {
      ops.push('median');
      args.push([]);
    } else {
      ops.push('add');
      args.push([g.int(lo, hi)]);
      added++;
    }
  }
  return { ops, args };
}

function fixed(values: number[], askEvery = 1): Input {
  const ops = ['RunningMedian'];
  const args: number[][] = [[]];
  values.forEach((v, i) => {
    ops.push('add');
    args.push([v]);
    if ((i + 1) % askEvery === 0) {
      ops.push('median');
      args.push([]);
    }
  });
  return { ops, args };
}

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [
      fixed([5]),
      fixed([1, 2]),
      fixed([2, 1]),
      fixed([V, V, -V, -V]),
      fixed([0, 0, 0, 0, 0]),
      fixed([1, 3, 5, 7, 9, 11]),
      fixed([11, 9, 7, 5, 3, 1]),
      fixed([-1, -2]),
    ];
    for (let r = 0; r < 10; r++) t.push(sequence(g, g.int(2, 40), -10, 10));
    for (let r = 0; r < 4; r++) t.push(sequence(g, g.int(1000, 5000), -V, V));
    t.push(sequence(g, MAX_CALLS, -V, V));
    t.push(fixed(Array.from({ length: MAX_CALLS / 2 }, (_, i) => V - i)));
    t.push(sequence(g, MAX_CALLS, 0, 3, 0.5));
    return t;
  },

  stress(g) {
    return sequence(g, g.int(1, 14), -5, 5, 0.5);
  },

  scale(g, n) {
    return sequence(g, Math.max(1, Math.min(MAX_CALLS, n)), -V, V);
  },

  validate({ ops, args }) {
    const c = new Constraints().check(ops.length - 1 <= MAX_CALLS, `at most ${MAX_CALLS} calls`);
    let added = 0;
    for (let i = 1; i < ops.length; i++) {
      if (ops[i] === 'add') {
        c.intRange(args[i]![0], -V, V, 'num');
        added++;
      } else {
        c.check(added > 0, 'median may only be called after at least one add');
      }
    }
    return c.result();
  },
});
