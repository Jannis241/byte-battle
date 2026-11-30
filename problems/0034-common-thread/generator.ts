import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { a: string; b: string };

const MAX_LEN = 1000;
const LOWER = 'abcdefghijklmnopqrstuvwxyz';

/** Two strings that share a hidden common subsequence. */
function related(g: Gen, len: number, shared: number, alphabet: string): Input {
  const core = g.string(shared, alphabet);
  const spread = (s: string) => {
    let out = '';
    for (const ch of s) {
      while (out.length < len - s.length && g.bool(0.5)) out += g.string(1, alphabet);
      out += ch;
    }
    while (out.length < len) out += g.string(1, alphabet);
    return out.slice(0, MAX_LEN);
  };
  return { a: spread(core), b: spread(core) };
}

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [
      { a: 'a', b: 'a' },
      { a: 'a', b: 'b' },
      { a: 'ab', b: 'ba' },
      { a: 'abcde', b: 'ace' },
      { a: 'abc', b: 'def' },
      { a: 'aaaa', b: 'aa' },
      { a: 'abcba', b: 'abcbcba' },
      { a: 'bsbininm', b: 'jmjkbkjkv' },
    ];
    for (let r = 0; r < 10; r++) t.push({ a: g.string(g.int(1, 12), 'abc'), b: g.string(g.int(1, 12), 'abc') });
    for (let r = 0; r < 4; r++) t.push(related(g, g.int(100, 600), g.int(20, 80), LOWER));
    t.push({ a: 'a'.repeat(MAX_LEN), b: 'a'.repeat(MAX_LEN) });
    t.push({ a: 'a'.repeat(MAX_LEN), b: 'b'.repeat(MAX_LEN) });
    t.push({ a: g.string(MAX_LEN, LOWER), b: g.string(MAX_LEN, LOWER) });
    t.push(related(g, MAX_LEN, 300, 'abcd'));
    return t;
  },

  stress(g) {
    return { a: g.string(g.int(1, 6), 'abc'), b: g.string(g.int(1, 6), 'abc') };
  },

  scale(g, n) {
    const len = Math.max(1, Math.min(MAX_LEN, n));
    return { a: g.string(len, LOWER), b: g.string(len, LOWER) };
  },

  validate({ a, b }) {
    const c = new Constraints().length(a, 1, MAX_LEN, 'a').length(b, 1, MAX_LEN, 'b');
    c.check(/^[a-z]*$/.test(a) && /^[a-z]*$/.test(b), 'only lowercase English letters are allowed');
    return c.result();
  },
});
