import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { s: string; t: string };

const MAX = 100_000;
const LETTERS = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';

function make(g: Gen, n: number, m: number, alphabet: string): Input {
  return { s: g.string(n, alphabet), t: g.string(m, alphabet) };
}

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [
      { s: 'a', t: 'a' },
      { s: 'a', t: 'b' },
      { s: 'a', t: 'A' },
      { s: 'ab', t: 'b' },
      { s: 'aa', t: 'aa' },
      { s: 'bba', t: 'ab' },
      { s: 'cabwefgewcwaefgcf', t: 'cae' },
      { s: 'abcabc', t: 'abcabcd' },
    ];
    for (let r = 0; r < 12; r++) t.push(make(g, g.int(1, 30), g.int(1, 4), 'abc'));
    for (let r = 0; r < 4; r++) t.push(make(g, g.int(1000, 20_000), g.int(5, 50), 'abcdefgh'));
    t.push(make(g, MAX, 52, LETTERS));
    t.push({ s: 'a'.repeat(MAX - 1) + 'b', t: 'ab' });
    t.push({ s: g.string(MAX - 1, 'ab') + 'c', t: 'abc' });
    t.push(make(g, MAX, 5000, 'abcde'));
    return t;
  },

  stress(g) {
    return make(g, g.int(1, 10), g.int(1, 3), 'abc');
  },

  scale(g, n) {
    const len = Math.max(1, Math.min(MAX, n));
    return make(g, len, Math.max(1, Math.floor(len / 50)), 'abcdefgh');
  },

  validate({ s, t }) {
    const c = new Constraints().length(s, 1, MAX, 's').length(t, 1, MAX, 't');
    c.check(/^[a-zA-Z]+$/.test(s) && /^[a-zA-Z]+$/.test(t), 'only English letters are allowed');
    return c.result();
  },
});
