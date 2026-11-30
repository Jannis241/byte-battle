import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Arg = string | number;
type Input = { ops: string[]; args: Arg[][] };

const MAX_CALLS = 100_000;
const MAX_T = 10_000_000;
const CHARS = 'abcdefghijklmnopqrstuvwxyz0123456789';

function sequence(g: Gen, calls: number, keys: string[], setShare: number, gap: number, valueLen = 8, earlyGets = false): Input {
  const ops = ['TimeStore'];
  const args: Arg[][] = [[]];
  let time = 0;
  for (let i = 0; i < calls; i++) {
    const key = g.pick(keys);
    if (g.bool(setShare) && time + gap <= MAX_T) {
      time += g.int(1, gap);
      ops.push('set');
      args.push([key, g.string(g.int(1, valueLen), CHARS), time]);
    } else {
      ops.push('get');
      // early timestamps make a backwards scan walk through the whole history
      args.push([key, earlyGets ? g.int(1, gap * 4) : g.int(1, Math.min(MAX_T, time + gap))]);
    }
  }
  return { ops, args };
}

const keyList = (g: Gen, n: number) => Array.from(new Set(Array.from({ length: n }, () => g.string(g.int(1, 6), 'abcxyz'))));

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [
      { ops: ['TimeStore', 'get'], args: [[], ['a', 1]] },
      { ops: ['TimeStore', 'set', 'get', 'get'], args: [[], ['a', 'x', 5], ['a', 4], ['a', 5]] },
      { ops: ['TimeStore', 'set', 'set', 'get', 'get'], args: [[], ['k', 'v1', 1], ['k', 'v2', MAX_T], ['k', MAX_T - 1], ['k', MAX_T]] },
      { ops: ['TimeStore', 'set', 'set', 'get'], args: [[], ['a', 'one', 1], ['b', 'two', 2], ['a', 2]] },
    ];
    for (let r = 0; r < 12; r++) t.push(sequence(g, g.int(2, 30), keyList(g, 3), 0.5, 4));
    for (let r = 0; r < 4; r++) t.push(sequence(g, g.int(1000, 10_000), keyList(g, 50), 0.5, 20));
    t.push(sequence(g, 70_000, ['hot'], 0.5, 50, 2, true));
    t.push(sequence(g, 20_000, keyList(g, 2000), 0.3, 50));
    return t;
  },

  stress(g) {
    return sequence(g, g.int(1, 15), ['a', 'b'], 0.5, 3);
  },

  scale(g, n) {
    return sequence(g, Math.max(1, Math.min(MAX_CALLS, n)), ['k'], 0.5, 20);
  },

  validate({ ops, args }) {
    const c = new Constraints().check(ops.length - 1 <= MAX_CALLS, `at most ${MAX_CALLS} calls`);
    let last = 0;
    for (let i = 1; i < ops.length; i++) {
      const a = args[i]!;
      const key = a[0] as string;
      c.check(typeof key === 'string' && /^[a-z0-9]{1,20}$/.test(key), 'invalid key');
      if (ops[i] === 'set') {
        c.check(typeof a[1] === 'string' && /^[a-z0-9]{1,20}$/.test(a[1] as string), 'invalid value');
        c.intRange(a[2], 1, MAX_T, 'timestamp');
        c.check((a[2] as number) > last, 'set timestamps must be strictly increasing');
        last = a[2] as number;
      } else {
        c.intRange(a[1], 1, MAX_T, 'timestamp');
      }
    }
    return c.result();
  },
});
