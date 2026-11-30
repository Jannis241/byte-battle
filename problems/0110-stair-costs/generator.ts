import { Constraints, defineGenerator } from '../../src/core/gen';

type Input = { cost: number[] };

const MAX_N = 100_000;

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [[0, 0], [1, 2], [2, 1], [5, 5, 5], [999, 0, 999, 0, 999], [0, 999, 999, 0]].map((cost) => ({ cost }));
    for (let r = 0; r < 12; r++) t.push({ cost: g.ints(g.int(2, 20), 0, 20) });
    for (let r = 0; r < 4; r++) t.push({ cost: g.ints(g.int(1000, 20_000), 0, 999) });
    t.push({ cost: g.ints(MAX_N, 0, 999) });
    t.push({ cost: Array.from({ length: MAX_N }, (_, i) => (i % 3 === 0 ? 999 : 1)) });
    return t;
  },

  stress(g) {
    return { cost: g.ints(g.int(2, 12), 0, 9) };
  },

  scale(g, n) {
    return { cost: g.ints(Math.max(2, Math.min(MAX_N, n)), 0, 999) };
  },

  validate({ cost }) {
    const c = new Constraints().length(cost, 2, MAX_N, 'cost');
    for (const x of cost) c.intRange(x, 0, 999, 'cost[i]');
    return c.result();
  },
});
