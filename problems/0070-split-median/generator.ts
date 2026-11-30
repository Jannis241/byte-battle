import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { a: number[]; b: number[] };

const MAX_N = 100_000;
const V = 1_000_000;

const sorted = (g: Gen, n: number, lo: number, hi: number) => g.ints(n, lo, hi).sort((x, y) => x - y);

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [
      { a: [1], b: [] },
      { a: [], b: [2, 3] },
      { a: [1], b: [1] },
      { a: [-V], b: [V] },
      { a: [1, 2, 3], b: [4, 5, 6, 7] },
      { a: [4, 5, 6, 7], b: [1, 2, 3] },
      { a: [1, 1, 1, 1], b: [1, 1] },
      { a: [2], b: [1, 3, 4, 5, 6] },
    ];
    for (let r = 0; r < 12; r++) t.push({ a: sorted(g, g.int(0, 10), -20, 20), b: sorted(g, g.int(1, 10), -20, 20) });
    for (let r = 0; r < 4; r++) t.push({ a: sorted(g, g.int(100, 5000), -V, V), b: sorted(g, g.int(100, 5000), -V, V) });
    t.push({ a: sorted(g, MAX_N, -V, V), b: sorted(g, MAX_N, -V, V) });
    t.push({ a: sorted(g, 1, -V, V), b: sorted(g, MAX_N, -V, V) });
    t.push({ a: sorted(g, MAX_N, -V, 0), b: sorted(g, 3, 1, V) });
    return t;
  },

  stress(g) {
    const a = sorted(g, g.int(0, 6), -8, 8);
    return { a, b: sorted(g, g.int(a.length === 0 ? 1 : 0, 6), -8, 8) };
  },

  scale(g, n) {
    const half = Math.max(1, Math.min(MAX_N, Math.floor(n / 2)));
    return { a: sorted(g, half, -V, V), b: sorted(g, half, -V, V) };
  },

  validate({ a, b }) {
    const c = new Constraints().length(a, 0, MAX_N, 'a').length(b, 0, MAX_N, 'b').check(a.length + b.length >= 1, 'at least one value is needed');
    for (const arr of [a, b]) {
      for (let i = 0; i < arr.length; i++) {
        c.intRange(arr[i], -V, V, 'values');
        if (i > 0) c.check(arr[i - 1]! <= arr[i]!, 'both arrays must be sorted');
      }
    }
    return c.result();
  },
});
