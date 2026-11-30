import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { a: string; b: string };

const MAX_LEN = 50_000;
const LOWER = 'abcdefghijklmnopqrstuvwxyz';

function shuffle(g: Gen, s: string): string {
  return g.shuffle([...s]).join('');
}

/** A pair that is a shuffle, or a shuffle with one letter changed / added. */
function make(g: Gen, len: number, alphabet: string): Input {
  const a = g.string(len, alphabet);
  let b = shuffle(g, a);
  const kind = g.int(0, 2);
  if (kind === 1) {
    const i = g.int(0, b.length - 1);
    const c = alphabet[(alphabet.indexOf(b[i]!) + 1) % alphabet.length]!;
    b = b.slice(0, i) + c + b.slice(i + 1);
  } else if (kind === 2 && b.length < MAX_LEN) {
    b += g.string(1, alphabet);
  }
  return { a, b };
}

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [
      { a: 'a', b: 'a' },
      { a: 'a', b: 'b' },
      { a: 'ab', b: 'ba' },
      { a: 'aab', b: 'abb' },
      { a: 'abc', b: 'ab' },
      { a: 'zz', b: 'zz' },
      { a: 'rat', b: 'car' },
    ];
    for (let r = 0; r < 12; r++) t.push(make(g, g.int(1, 20), 'abc'));
    for (let r = 0; r < 4; r++) t.push(make(g, g.int(1000, 10_000), LOWER));
    t.push(make(g, MAX_LEN - 1, LOWER));
    t.push({ a: 'a'.repeat(MAX_LEN), b: 'a'.repeat(MAX_LEN - 1) + 'b' });
    t.push({ a: g.string(MAX_LEN, LOWER), b: g.string(MAX_LEN, LOWER) });
    return t;
  },

  stress(g) {
    return make(g, g.int(1, 6), 'ab');
  },

  scale(g, n) {
    const a = g.string(Math.max(1, Math.min(MAX_LEN, n)), LOWER);
    return { a, b: shuffle(g, a) };
  },

  validate({ a, b }) {
    const c = new Constraints().length(a, 1, MAX_LEN, 'a').length(b, 1, MAX_LEN, 'b');
    c.check(/^[a-z]+$/.test(a) && /^[a-z]+$/.test(b), 'only lowercase English letters are allowed');
    return c.result();
  },
});
