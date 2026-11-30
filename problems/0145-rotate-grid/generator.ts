import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { grid: number[][] };

const MAX_N = 300;

function make(g: Gen, n: number, lo: number, hi: number): Input {
  return { grid: Array.from({ length: n }, () => g.ints(n, lo, hi)) };
}

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [[[0]], [[1, 2], [3, 4]], [[5, 1, 9, 11], [2, 4, 8, 10], [13, 3, 6, 7], [15, 14, 12, 16]]].map((grid) => ({ grid }));
    for (let n = 3; n <= 7; n++) t.push({ grid: Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => r * n + c)) });
    for (let r = 0; r < 8; r++) t.push(make(g, g.int(1, 8), -9, 9));
    for (let r = 0; r < 3; r++) t.push(make(g, g.int(50, 150), -1000, 1000));
    t.push(make(g, MAX_N, -1000, 1000));
    t.push(make(g, MAX_N - 1, 0, 9));
    return t;
  },

  stress(g) {
    return make(g, g.int(1, 6), -5, 5);
  },

  scale(g, n) {
    return make(g, Math.max(1, Math.min(MAX_N, Math.round(Math.sqrt(n)))), 0, 9);
  },

  validate({ grid }) {
    const n = grid.length;
    const c = new Constraints().length(grid, 1, MAX_N, 'grid');
    for (const row of grid) {
      c.check(row.length === n, 'grid must be square');
      for (const v of row) c.intRange(v, -1000, 1000, 'grid[r][c]');
    }
    return c.result();
  },
});
