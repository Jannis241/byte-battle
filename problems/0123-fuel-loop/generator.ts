import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { fuel: number[]; cost: number[] };

const MAX_N = 100_000;
const MAX_V = 10_000;

function random(g: Gen, n: number, hi: number): Input {
  return { fuel: g.ints(n, 0, hi), cost: g.ints(n, 0, hi) };
}

/** fuel == cost everywhere, then one deficit at `bad` and optionally the matching surplus at `good`. */
function balanced(g: Gen, n: number, hi: number, bad: number, good: number | null): Input {
  const fuel = g.ints(n, 1, hi - 1);
  const cost = [...fuel];
  cost[bad]! += 1;
  if (good !== null) fuel[good]! += 1;
  return { fuel, cost };
}

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [
      { fuel: [0], cost: [0] },
      { fuel: [5], cost: [4] },
      { fuel: [4], cost: [5] },
      { fuel: [1, 0], cost: [0, 1] },
      { fuel: [0, 1], cost: [1, 0] },
      { fuel: [3, 1, 1], cost: [1, 2, 2] },
      { fuel: [5, 1, 2, 3, 4], cost: [4, 4, 1, 5, 1] },
      { fuel: [2, 0, 0, 3], cost: [1, 1, 1, 2] },
    ];
    for (let r = 0; r < 12; r++) t.push(random(g, g.int(1, 10), 5));
    for (let r = 0; r < 4; r++) t.push(random(g, g.int(1000, 20_000), 100));
    for (let r = 0; r < 2; r++) {
      const n = g.int(1000, 20_000);
      t.push(balanced(g, n, 100, g.int(0, n - 1), g.int(0, n - 1)));
    }
    t.push(balanced(g, MAX_N, MAX_V, MAX_N - 1, null)); // -1, but every start drives almost all the way
    t.push(balanced(g, MAX_N, MAX_V, MAX_N - 2, MAX_N - 1)); // only the last station works
    t.push(random(g, MAX_N, MAX_V));
    return t;
  },

  stress(g) {
    return random(g, g.int(1, 8), 4);
  },

  scale(g, n) {
    const size = Math.max(2, Math.min(MAX_N, n));
    return balanced(g, size, MAX_V, size - 1, null);
  },

  validate({ fuel, cost }) {
    const c = new Constraints().length(fuel, 1, MAX_N, 'fuel').length(cost, 1, MAX_N, 'cost');
    c.check(fuel.length === cost.length, 'fuel and cost must have the same length');
    for (const v of fuel) c.intRange(v, 0, MAX_V, 'fuel[i]');
    for (const v of cost) c.intRange(v, 0, MAX_V, 'cost[i]');
    return c.result();
  },
});
