import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { ops: string[]; args: string[][] };

const MAX_LEN = 25;
const MAX_CALLS = 10_000;

/** Replace up to `dots` random positions with '.' */
function blur(g: Gen, w: string, dots: number): string {
  const chars = [...w];
  for (let d = 0; d < dots; d++) chars[g.int(0, chars.length - 1)] = '.';
  return chars.join('');
}

function sequence(g: Gen, calls: number, maxLen: number, alphabet: string): Input {
  const known: string[] = [];
  const ops = ['WordDictionary'];
  const args: string[][] = [[]];
  for (let i = 0; i < calls; i++) {
    if (known.length === 0 || g.bool(0.4)) {
      const w = known.length && g.bool(0.3) ? g.pick(known) + g.string(1, alphabet) : g.string(g.int(1, maxLen), alphabet);
      ops.push('addWord');
      args.push([w.slice(0, MAX_LEN)]);
      known.push(w.slice(0, MAX_LEN));
    } else {
      let p: string;
      const kind = g.int(0, 3);
      if (kind === 0) p = g.string(g.int(1, maxLen), alphabet);
      else if (kind === 1) p = g.pick(known);
      else p = blur(g, g.pick(known), g.int(1, 2));
      if (g.bool(0.15)) p = p.length > 1 ? p.slice(0, -1) : p + '.';
      ops.push('search');
      args.push([p]);
    }
  }
  return { ops, args };
}

/** Many words with a long common prefix: a linear scan compares long prefixes for every word. */
function sharedPrefix(g: Gen): Input {
  const ops = ['WordDictionary'];
  const args: string[][] = [[]];
  const prefix = 'a'.repeat(20);
  const words: string[] = [];
  for (let i = 0; i < MAX_CALLS / 2; i++) {
    const w = prefix + g.string(5, 'abcdefghijklmnopqrstuvwxyz');
    words.push(w);
    ops.push('addWord');
    args.push([w]);
  }
  for (let i = 0; i < MAX_CALLS / 2; i++) {
    const base = g.bool(0.5) ? g.pick(words) : prefix + g.string(5, 'abcdefghijklmnopqrstuvwxyz');
    const kind = g.int(0, 2);
    const p = kind === 0 ? base : kind === 1 ? blur(g, base, 1) : base.slice(0, MAX_LEN - 2) + '..';
    ops.push('search');
    args.push([p]);
  }
  return { ops, args };
}

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [
      { ops: ['WordDictionary', 'addWord', 'search', 'search', 'search'], args: [[], ['a'], ['a'], ['.'], ['b']] },
      { ops: ['WordDictionary', 'addWord', 'search', 'search'], args: [[], ['abc'], ['ab'], ['ab.']] },
      { ops: ['WordDictionary', 'addWord', 'addWord', 'search', 'search'], args: [[], ['ab'], ['abcd'], ['abc'], ['ab..']] },
      { ops: ['WordDictionary', 'addWord', 'search', 'search'], args: [[], ['z'.repeat(MAX_LEN)], ['z'.repeat(MAX_LEN - 2) + '..'], ['.' + 'z'.repeat(MAX_LEN - 2)]] },
      { ops: ['WordDictionary', 'search', 'addWord', 'search'], args: [[], ['..'], ['xy'], ['..']] },
    ];
    for (let r = 0; r < 10; r++) t.push(sequence(g, g.int(5, 40), 4, 'ab'));
    for (let r = 0; r < 4; r++) t.push(sequence(g, g.int(500, 3000), 8, 'abcde'));
    t.push(sequence(g, MAX_CALLS, 6, 'abc'));
    t.push(sequence(g, MAX_CALLS, MAX_LEN, 'abcdefghijklmnopqrstuvwxyz'));
    t.push(sharedPrefix(g));
    return t;
  },

  stress(g) {
    return sequence(g, g.int(1, 15), 3, 'ab');
  },

  scale(g, n) {
    return sequence(g, Math.max(1, Math.min(MAX_CALLS, n)), 10, 'abcdef');
  },

  validate({ ops, args }) {
    const c = new Constraints().check(ops.length - 1 <= MAX_CALLS, `at most ${MAX_CALLS} calls`);
    for (let i = 1; i < args.length; i++) {
      const w = args[i]![0] ?? '';
      c.length(w, 1, MAX_LEN, ops[i] === 'search' ? 'pattern' : 'word');
      if (ops[i] === 'search') {
        c.check(/^[a-z.]+$/.test(w), 'patterns may only contain lowercase letters and dots');
        c.check([...w].filter((ch) => ch === '.').length <= 2, 'a pattern may contain at most 2 dots');
      } else c.check(/^[a-z]+$/.test(w), 'words may only contain lowercase English letters');
    }
    return c.result();
  },
});
