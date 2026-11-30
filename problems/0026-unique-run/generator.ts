import { Constraints, defineGenerator } from '../../src/core/gen';

type Input = { s: string };

const MAX_LEN = 100_000;
const PRINTABLE = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)).join('');

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [
      { s: 'a' },
      { s: ' ' },
      { s: 'aa' },
      { s: 'ab' },
      { s: 'aab' },
      { s: 'abba' },
      { s: 'dvdf' },
      { s: 'pwwkew' },
      { s: 'abcdefghijklmnopqrstuvwxyz' },
      { s: PRINTABLE },
      { s: PRINTABLE + PRINTABLE },
      { s: 'a b c a b c' },
      { s: '"\\\'\\"' },
    ];
    for (let r = 0; r < 10; r++) t.push({ s: g.string(g.int(1, 40), 'abcde') });
    for (let r = 0; r < 4; r++) t.push({ s: g.string(g.int(1000, 10_000), PRINTABLE) });
    t.push({ s: 'z'.repeat(MAX_LEN) });
    t.push({ s: g.string(MAX_LEN, 'ab') });
    t.push({ s: g.string(MAX_LEN, PRINTABLE) });
    t.push({ s: Array.from({ length: MAX_LEN }, (_, i) => PRINTABLE[i % 95]).join('') });
    return t;
  },

  stress(g) {
    return { s: g.string(g.int(1, 12), 'abc ') };
  },

  scale(g, n) {
    return { s: g.string(Math.max(1, n), PRINTABLE) };
  },

  validate({ s }) {
    const c = new Constraints().length(s, 1, MAX_LEN, 's');
    c.check(/^[\x20-\x7e]*$/.test(s), 's may only contain printable ASCII characters');
    return c.result();
  },
});
