import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { ops: string[]; args: number[][] };

const MAX_CALLS = 100_000;
const MIN = -(2 ** 31);
const MAX = 2 ** 31 - 1;

/** Random calls that never pop/top/getMin on an empty stack. */
function sequence(g: Gen, calls: number, lo: number, hi: number, pushShare = 0.5): Input {
  const ops = ['MinStack'];
  const args: number[][] = [[]];
  let size = 0;
  for (let i = 0; i < calls; i++) {
    if (size === 0 || g.bool(pushShare)) {
      ops.push('push');
      args.push([g.int(lo, hi)]);
      size++;
    } else {
      const op = g.pick(['pop', 'top', 'getMin', 'getMin']);
      ops.push(op);
      args.push([]);
      if (op === 'pop') size--;
    }
  }
  return { ops, args };
}

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [
      { ops: ['MinStack', 'push', 'getMin', 'top'], args: [[], [7], [], []] },
      { ops: ['MinStack', 'push', 'push', 'getMin', 'pop', 'getMin'], args: [[], [MIN], [MAX], [], [], []] },
      { ops: ['MinStack', 'push', 'push', 'push', 'getMin', 'pop', 'getMin'], args: [[], [2], [2], [2], [], [], []] },
      { ops: ['MinStack', 'push', 'push', 'pop', 'push', 'getMin', 'top'], args: [[], [4], [1], [], [9], [], []] },
    ];
    for (let r = 0; r < 12; r++) t.push(sequence(g, g.int(5, 40), -10, 10));
    for (let r = 0; r < 4; r++) t.push(sequence(g, g.int(1000, 10_000), MIN, MAX));
    // a tall stack and many getMin calls: scanning would be quadratic
    const tall: Input = { ops: ['MinStack'], args: [[]] };
    for (let i = 0; i < 50_000; i++) {
      tall.ops.push('push');
      tall.args.push([50_000 - i]);
    }
    for (let i = 0; i < 49_999; i++) {
      tall.ops.push('getMin');
      tall.args.push([]);
    }
    t.push(tall);
    t.push(sequence(g, 10_000, MIN, MAX, 0.6));
    t.push(sequence(g, MAX_CALLS, -5, 5, 0.55));
    return t;
  },

  stress(g) {
    return sequence(g, g.int(1, 15), -5, 5);
  },

  scale(g, n) {
    return sequence(g, Math.max(1, Math.min(MAX_CALLS, n)), MIN, MAX, 0.6);
  },

  validate({ ops, args }) {
    const c = new Constraints().check(ops.length - 1 <= MAX_CALLS, `at most ${MAX_CALLS} calls`);
    let size = 0;
    for (let i = 1; i < ops.length; i++) {
      if (ops[i] === 'push') {
        c.intRange(args[i]![0], MIN, MAX, 'val');
        size++;
      } else {
        c.check(size > 0, `${ops[i]} is called on an empty stack`);
        if (ops[i] === 'pop') size--;
      }
    }
    return c.result();
  },
});
