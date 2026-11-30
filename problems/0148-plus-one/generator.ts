import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { digits: number[] };

const MAX_N = 10_000;

/** A random number with `nines` trailing 9s. */
function make(g: Gen, n: number, nines: number): Input {
  const digits = Array.from({ length: n }, (_, i) => (i >= n - nines ? 9 : i === 0 ? g.int(1, 9) : g.int(0, 9)));
  if (nines < n && n > 0) digits[n - nines - 1] = n - nines - 1 === 0 ? g.int(1, 8) : g.int(0, 8);
  return { digits };
}

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [[0], [1], [8], [9], [1, 0], [1, 9], [9, 9], [9, 8], [4, 3, 2, 1], [8, 9, 9, 9]].map((digits) => ({ digits }));
    for (let r = 0; r < 10; r++) {
      const n = g.int(1, 12);
      t.push(make(g, n, g.int(0, n)));
    }
    for (let r = 0; r < 3; r++) t.push(make(g, g.int(500, 5000), g.int(0, 20)));
    t.push({ digits: Array.from({ length: MAX_N }, () => 9) });
    t.push(make(g, MAX_N, MAX_N - 1));
    t.push(make(g, MAX_N, 0));
    return t;
  },

  stress(g) {
    const n = g.int(1, 8);
    return make(g, n, g.int(0, n));
  },

  scale(g, n) {
    return { digits: Array.from({ length: Math.max(1, Math.min(MAX_N, n)) }, () => 9) };
  },

  validate({ digits }) {
    const c = new Constraints().length(digits, 1, MAX_N, 'digits');
    for (const d of digits) c.intRange(d, 0, 9, 'digits[i]');
    c.check(digits[0] !== 0 || digits.length === 1, 'no leading zeros');
    return c.result();
  },
});
