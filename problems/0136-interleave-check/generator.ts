import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { a: string; b: string; mixed: string };

const MAX = 1000;

/** A random interleaving of a and b; with `spoil`, two neighbouring letters of the result are swapped. */
function make(g: Gen, a: string, b: string, spoil: boolean): Input {
  const out: string[] = [];
  let i = 0, j = 0;
  while (i < a.length || j < b.length) {
    if (j >= b.length || (i < a.length && g.bool())) out.push(a[i++]!);
    else out.push(b[j++]!);
  }
  if (spoil && out.length >= 2) {
    const k = g.int(0, out.length - 2);
    [out[k], out[k + 1]] = [out[k + 1]!, out[k]!];
  }
  return { a, b, mixed: out.join('') };
}

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [
      { a: '', b: '', mixed: '' },
      { a: 'a', b: '', mixed: 'a' },
      { a: '', b: 'b', mixed: 'a' },
      { a: 'a', b: 'b', mixed: 'ab' },
      { a: 'a', b: 'b', mixed: 'ba' },
      { a: 'ab', b: 'c', mixed: 'abcd' },
      { a: 'ab', b: 'ab', mixed: 'aabb' },
      { a: 'ab', b: 'ab', mixed: 'abba' },
      { a: 'aa', b: 'ab', mixed: 'aaba' },
      { a: 'abc', b: 'xyz', mixed: 'axbycz' },
    ];
    for (let r = 0; r < 12; r++) t.push(make(g, g.string(g.int(0, 5), 'ab'), g.string(g.int(0, 5), 'ab'), g.bool()));
    for (let r = 0; r < 4; r++) t.push(make(g, g.string(g.int(100, 600), 'abc'), g.string(g.int(100, 600), 'abc'), r % 2 === 0));
    // the same letter everywhere except one spot near the end: plain recursion explores every split
    t.push({ a: 'a'.repeat(MAX), b: 'a'.repeat(MAX - 1) + 'b', mixed: 'a'.repeat(2 * MAX - 2) + 'ba' });
    t.push({ a: 'a'.repeat(MAX), b: 'a'.repeat(MAX), mixed: 'a'.repeat(2 * MAX - 1) + 'b' });
    t.push(make(g, g.string(MAX, 'ab'), g.string(MAX, 'ab'), false));
    t.push(make(g, g.string(MAX, 'ab'), g.string(MAX, 'ab'), true));
    return t;
  },

  stress(g) {
    return make(g, g.string(g.int(0, 4), 'ab'), g.string(g.int(0, 4), 'ab'), g.bool());
  },

  scale(g, n) {
    const len = Math.max(1, Math.min(MAX, Math.round(Math.sqrt(n) * 3)));
    return make(g, g.string(len, 'ab'), g.string(len, 'ab'), false);
  },

  validate({ a, b, mixed }) {
    return new Constraints()
      .check(a.length <= MAX && b.length <= MAX && mixed.length <= 2 * MAX, 'strings too long')
      .check(/^[a-z]*$/.test(a + b + mixed), 'strings consist of lowercase letters')
      .result();
  },
});
