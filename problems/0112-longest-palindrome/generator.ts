import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { s: string };

const MAX_N = 2000;
const ALNUM = 'abcdefghijklmnopqrstuvwxyz0123456789';

/** Random text with a palindrome planted somewhere. */
function planted(g: Gen, n: number, alphabet: string): Input {
  const half = g.string(g.int(1, Math.max(1, Math.floor(n / 4))), alphabet);
  const pal = half + (g.bool() ? g.string(1, alphabet) : '') + [...half].reverse().join('');
  const rest = Math.max(0, n - pal.length);
  const left = g.int(0, rest);
  return { s: (g.string(left, alphabet) + pal + g.string(rest - left, alphabet)).slice(0, n) };
}

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = ['a', 'ab', 'aa', 'abc', 'aba', 'abba', 'abcba12321', '1x1y1x1', 'abacdfgdcaba'].map((s) => ({ s }));
    for (let r = 0; r < 10; r++) t.push({ s: g.string(g.int(1, 20), 'ab') });
    for (let r = 0; r < 4; r++) t.push(planted(g, g.int(100, MAX_N), ALNUM));
    t.push({ s: 'a'.repeat(MAX_N) });
    t.push({ s: g.string(MAX_N, 'ab') });
    t.push({ s: 'ab'.repeat(MAX_N / 2) });
    t.push(planted(g, MAX_N, 'abc'));
    return t;
  },

  stress(g) {
    return { s: g.string(g.int(1, 10), 'abc') };
  },

  scale(g, n) {
    return { s: 'a'.repeat(Math.max(1, Math.min(MAX_N, n))) };
  },

  validate({ s }) {
    return new Constraints().length(s, 1, MAX_N, 's').check(/^[a-z0-9]+$/.test(s), 'only lowercase letters and digits are allowed').result();
  },
});
