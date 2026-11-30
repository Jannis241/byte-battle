import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { grid: number[][] };

const MAX = 300;
const MIN_V = -(2 ** 31);
const MAX_V = 2 ** 31 - 1;

/** Random values with a given share of zeros. */
function make(g: Gen, m: number, n: number, zeroShare: number, lo = -9, hi = 9): Input {
  return { grid: Array.from({ length: m }, () => Array.from({ length: n }, () => (g.bool(zeroShare) ? 0 : g.int(lo, hi) || 1))) };
}

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [[[0]], [[1]], [[0, 1]], [[1], [0]], [[1, 2], [3, 0]], [[0, 0], [0, 0]], [[1, 2, 3], [4, 5, 6]], [[5, 0, 5], [5, 5, 5], [0, 5, 5]]].map((grid) => ({ grid }));
    for (let r = 0; r < 12; r++) t.push(make(g, g.int(1, 6), g.int(1, 6), 0.12));
    for (let r = 0; r < 3; r++) t.push(make(g, g.int(50, 200), g.int(50, 200), 0.002, MIN_V, MAX_V));
    t.push(make(g, MAX, MAX, 0.0005, MIN_V, MAX_V));
    t.push(make(g, MAX, MAX, 0.3));
    t.push(make(g, 1, MAX, 0.01));
    return t;
  },

  stress(g) {
    return make(g, g.int(1, 5), g.int(1, 5), 0.15);
  },

  scale(g, n) {
    const side = Math.max(1, Math.min(MAX, Math.round(Math.sqrt(n))));
    return make(g, side, side, 0.01);
  },

  validate({ grid }) {
    const c = new Constraints().length(grid, 1, MAX, 'grid');
    const n = grid[0]?.length ?? 0;
    c.check(n >= 1 && n <= MAX, `1 <= n <= ${MAX}`);
    for (const row of grid) {
      c.check(row.length === n, 'all rows must have the same length');
      for (const v of row) c.intRange(v, MIN_V, MAX_V, 'grid[r][c]');
    }
    return c.result();
  },
});
