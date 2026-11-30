import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { a: number[]; b: number[] };

const MAX_N = 100_000;
const V = 1_000_000_000;

const sorted = (g: Gen, n: number, lo: number, hi: number) => g.ints(n, lo, hi).sort((x, y) => x - y);

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [
      { a: [], b: [] },
      { a: [1], b: [] },
      { a: [], b: [-V] },
      { a: [1], b: [1] },
      { a: [5, 6, 7], b: [1, 2] },
      { a: [1, 3, 5], b: [2, 4, 6] },
      { a: [-V, V], b: [0] },
    ];
    for (let r = 0; r < 12; r++) t.push({ a: sorted(g, g.int(0, 12), -10, 10), b: sorted(g, g.int(0, 12), -10, 10) });
    for (let r = 0; r < 4; r++) t.push({ a: sorted(g, g.int(1000, 10_000), -V, V), b: sorted(g, g.int(1000, 10_000), -V, V) });
    t.push({ a: sorted(g, MAX_N / 2, -1000, 1000), b: sorted(g, MAX_N / 2, -1000, 1000) });
    t.push({ a: Array.from({ length: MAX_N / 2 }, (_, i) => i), b: [] });
    return t;
  },

  stress(g) {
    return { a: sorted(g, g.int(0, 6), -5, 5), b: sorted(g, g.int(0, 6), -5, 5) };
  },

  scale(g, n) {
    const half = Math.max(1, Math.min(MAX_N, Math.floor(n / 2)));
    return { a: sorted(g, half, -V, V), b: sorted(g, half, -V, V) };
  },

  validate({ a, b }) {
    const c = new Constraints().length(a, 0, MAX_N, 'a').length(b, 0, MAX_N, 'b');
    for (const l of [a, b]) {
      for (let i = 0; i < l.length; i++) {
        c.intRange(l[i], -V, V, 'node.val');
        if (i > 0) c.check(l[i - 1]! <= l[i]!, 'both lists must be sorted');
      }
    }
    return c.result();
  },
});
