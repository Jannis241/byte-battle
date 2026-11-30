import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { a: number[]; b: number[] };

const MAX_N = 10_000;

/** Digits of a number, least significant first, without leading zeros. */
function number(g: Gen, len: number, digits = '0123456789'): number[] {
  const d = g.array(len, () => Number(g.pick([...digits])));
  if (len > 1 && d[len - 1] === 0) d[len - 1] = g.int(1, 9);
  return d;
}

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [
      { a: [0], b: [0] },
      { a: [5], b: [5] },
      { a: [1], b: [9, 9, 9] },
      { a: [9, 9, 9], b: [1] },
      { a: [1, 8], b: [0] },
      { a: [2, 4, 3], b: [5, 6, 4] },
    ];
    for (let r = 0; r < 12; r++) t.push({ a: number(g, g.int(1, 8)), b: number(g, g.int(1, 8)) });
    for (let r = 0; r < 4; r++) t.push({ a: number(g, g.int(500, 5000)), b: number(g, g.int(500, 5000)) });
    t.push({ a: Array.from({ length: MAX_N }, () => 9), b: [1] });
    t.push({ a: number(g, MAX_N), b: number(g, MAX_N) });
    t.push({ a: number(g, MAX_N, '89'), b: number(g, MAX_N - 1, '12') });
    return t;
  },

  stress(g) {
    return { a: number(g, g.int(1, 5)), b: number(g, g.int(1, 5)) };
  },

  scale(g, n) {
    const len = Math.max(1, Math.min(MAX_N, n));
    return { a: number(g, len), b: number(g, len) };
  },

  validate({ a, b }) {
    const c = new Constraints().length(a, 1, MAX_N, 'a').length(b, 1, MAX_N, 'b');
    for (const l of [a, b]) {
      for (const d of l) c.intRange(d, 0, 9, 'digit');
      c.check(l.length === 1 || l[l.length - 1] !== 0, 'no leading zeros');
    }
    return c.result();
  },
});
