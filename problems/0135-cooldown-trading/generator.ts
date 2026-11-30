import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { prices: number[] };

const MAX_N = 100_000;
const MAX_P = 10_000;

/** A random walk of prices. */
function walk(g: Gen, n: number, step: number): number[] {
  let p = g.int(0, MAX_P);
  return Array.from({ length: n }, () => {
    p = Math.max(0, Math.min(MAX_P, p + g.int(-step, step)));
    return p;
  });
}

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [[5], [1, 2], [2, 1], [1, 2, 3], [1, 3, 1, 3], [1, 3, 1, 3, 1, 3], [2, 1, 4], [3, 3, 5, 0, 0, 3, 1, 4], [6, 1, 3, 2, 4, 7]].map((prices) => ({ prices }));
    for (let r = 0; r < 12; r++) t.push({ prices: g.ints(g.int(1, 10), 0, 10) });
    for (let r = 0; r < 4; r++) t.push({ prices: walk(g, g.int(1000, 20_000), 50) });
    t.push({ prices: walk(g, MAX_N, 30) });
    t.push({ prices: g.ints(MAX_N, 0, MAX_P) });
    t.push({ prices: Array.from({ length: MAX_N }, (_, i) => (i % 3 === 2 ? 0 : (i % 3) * MAX_P)) });
    t.push({ prices: Array.from({ length: MAX_N }, (_, i) => MAX_P - Math.floor(i / 10)) });
    return t;
  },

  stress(g) {
    return { prices: g.ints(g.int(1, 9), 0, 8) };
  },

  scale(g, n) {
    return { prices: walk(g, Math.max(1, Math.min(MAX_N, n)), 30) };
  },

  validate({ prices }) {
    const c = new Constraints().length(prices, 1, MAX_N, 'prices');
    for (const p of prices) c.intRange(p, 0, MAX_P, 'prices[i]');
    return c.result();
  },
});
