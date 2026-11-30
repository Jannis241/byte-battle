import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { prices: number[] };

const MAX_N = 100_000;
const P = 10_000;

function walk(g: Gen, n: number, step: number): Input {
  let p = g.int(0, P);
  return { prices: g.array(n, () => (p = Math.max(0, Math.min(P, p + g.int(-step, step))))) };
}

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [[5], [1, 2], [2, 1], [3, 3, 3], [0, P], [P, 0, P], [2, 1, 2, 0, 1]].map((prices) => ({ prices }));
    for (let r = 0; r < 12; r++) t.push({ prices: g.ints(g.int(1, 30), 0, 20) });
    for (let r = 0; r < 4; r++) t.push(walk(g, g.int(1000, 20_000), 30));
    t.push({ prices: Array.from({ length: MAX_N }, (_, i) => P - Math.floor((i * P) / MAX_N)) });
    t.push(walk(g, MAX_N, 50));
    t.push({ prices: Array.from({ length: MAX_N }, (_, i) => (i % 2 ? P : 0)) });
    return t;
  },

  stress(g) {
    return { prices: g.ints(g.int(1, 10), 0, 9) };
  },

  scale(g, n) {
    return walk(g, Math.max(1, Math.min(MAX_N, n)), 50);
  },

  validate({ prices }) {
    const c = new Constraints().length(prices, 1, MAX_N, 'prices');
    for (const x of prices) c.intRange(x, 0, P, 'prices[i]');
    return c.result();
  },
});
