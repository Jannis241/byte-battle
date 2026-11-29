import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { ops: string[]; args: string[][] };

const MAX_LEN = 200;
const MAX_CALLS = 30_000;

/** Calls on words over a small alphabet, so that prefixes are shared and queries hit. */
function sequence(g: Gen, calls: number, maxLen: number, alphabet: string): Input {
  const known: string[] = [];
  const word = () => g.string(g.int(1, maxLen), alphabet);
  const ops = ['PrefixTree'];
  const args: string[][] = [[]];
  for (let i = 0; i < calls; i++) {
    const kind = g.int(0, 2);
    let w: string;
    if (known.length > 0 && g.bool(0.6)) {
      const base = g.pick(known);
      // an inserted word, one of its prefixes, or a small variation
      w = g.pick([base, base.slice(0, g.int(1, base.length)), base + g.string(1, alphabet)]);
    } else {
      w = word();
    }
    if (w.length > MAX_LEN) w = w.slice(0, MAX_LEN);
    if (kind === 0) {
      ops.push('insert');
      known.push(w);
    } else {
      ops.push(kind === 1 ? 'contains' : 'hasPrefix');
    }
    args.push([w]);
  }
  return { ops, args };
}

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [
      { ops: ['PrefixTree', 'insert', 'contains'], args: [[], ['a'], ['a']] },
      { ops: ['PrefixTree', 'insert', 'contains', 'hasPrefix'], args: [[], ['abc'], ['ab'], ['abcd']] },
      { ops: ['PrefixTree', 'insert', 'insert', 'contains', 'contains'], args: [[], ['zz'], ['zz'], ['zz'], ['z']] },
      {
        ops: ['PrefixTree', 'insert', 'hasPrefix', 'contains'],
        args: [[], ['q'.repeat(MAX_LEN)], ['q'.repeat(MAX_LEN - 1)], ['q'.repeat(MAX_LEN)]],
      },
    ];
    for (let r = 0; r < 10; r++) t.push(sequence(g, g.int(5, 40), 5, 'ab'));
    for (let r = 0; r < 4; r++) t.push(sequence(g, g.int(500, 3000), 12, 'abcde'));
    t.push(sequence(g, MAX_CALLS, 10, 'abc'));
    t.push(sequence(g, MAX_CALLS, 30, 'abcdefghijklmnopqrstuvwxyz'));
    t.push(sequence(g, 2000, MAX_LEN, 'xy'));
    return t;
  },

  stress(g) {
    return sequence(g, g.int(1, 15), 4, 'ab');
  },

  scale(g, n) {
    return sequence(g, Math.max(1, Math.min(MAX_CALLS, n)), 12, 'abcdef');
  },

  validate({ ops, args }) {
    const c = new Constraints().check(ops.length - 1 <= MAX_CALLS, `at most ${MAX_CALLS} calls`);
    for (let i = 1; i < args.length; i++) {
      const w = args[i]![0] ?? '';
      c.length(w, 1, MAX_LEN, ops[i] === 'hasPrefix' ? 'prefix' : 'word');
      c.check(/^[a-z]+$/.test(w), 'words may only contain lowercase English letters');
    }
    return c.result();
  },
});
