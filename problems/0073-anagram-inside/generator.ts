import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { pattern: string; text: string };

const MAX = 100_000;

/** text with (or without) a shuffled copy of pattern hidden inside. */
function make(g: Gen, m: number, n: number, alphabet: string, hide: boolean): Input {
  const pattern = g.string(m, alphabet);
  let text = g.string(n, alphabet);
  if (hide && m <= n) {
    const at = g.int(0, n - m);
    text = text.slice(0, at) + g.shuffle([...pattern]).join('') + text.slice(at + m);
  }
  return { pattern, text };
}

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [
      { pattern: 'a', text: 'a' },
      { pattern: 'a', text: 'b' },
      { pattern: 'ab', text: 'a' },
      { pattern: 'abc', text: 'cba' },
      { pattern: 'aab', text: 'abab' },
      { pattern: 'aab', text: 'abba' },
      { pattern: 'xyz', text: 'afdgzyxksldfm' },
    ];
    for (let r = 0; r < 12; r++) t.push(make(g, g.int(1, 5), g.int(1, 30), 'abc', g.bool()));
    for (let r = 0; r < 4; r++) t.push(make(g, g.int(10, 500), g.int(1000, 20_000), 'abcde', g.bool()));
    t.push(make(g, 5000, MAX, 'ab', false));
    t.push(make(g, 5000, MAX, 'ab', true));
    t.push(make(g, 26, MAX, 'abcdefghijklmnopqrstuvwxyz', true));
    t.push({ pattern: 'a'.repeat(50_000), text: 'a'.repeat(49_999) + 'b' + 'a'.repeat(50_000) });
    return t;
  },

  stress(g) {
    return make(g, g.int(1, 3), g.int(1, 8), 'ab', g.bool());
  },

  scale(g, n) {
    const len = Math.max(2, Math.min(MAX, n));
    return make(g, Math.max(1, Math.floor(len / 10)), len, 'abcd', false);
  },

  validate({ pattern, text }) {
    const c = new Constraints().length(pattern, 1, MAX, 'pattern').length(text, 1, MAX, 'text');
    c.check(/^[a-z]+$/.test(pattern) && /^[a-z]+$/.test(text), 'only lowercase English letters are allowed');
    return c.result();
  },
});
