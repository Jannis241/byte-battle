import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { grid: number[][] };

const MAX = 200;
const MAX_V = 2 ** 31 - 1;

function random(g: Gen, m: number, n: number, hi: number): Input {
  return { grid: Array.from({ length: m }, () => g.ints(n, 0, hi)) };
}

/** Values rise along a snake through the grid: one path covers every cell. */
function snake(m: number, n: number): Input {
  return { grid: Array.from({ length: m }, (_, r) => Array.from({ length: n }, (_, c) => r * n + (r % 2 === 0 ? c : n - 1 - c))) };
}

/** grid[r][c] = r + c: an exponential number of increasing paths, all short. */
function diagonal(m: number, n: number): Input {
  return { grid: Array.from({ length: m }, (_, r) => Array.from({ length: n }, (_, c) => r + c)) };
}

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [[[0]], [[1, 2]], [[2, 1]], [[1, 1]], [[1], [2], [3]], [[1, 2, 3], [6, 5, 4], [7, 8, 9]], [[3, 3], [3, 3]], [[MAX_V, 0]]].map((grid) => ({ grid }));
    for (let r = 0; r < 12; r++) t.push(random(g, g.int(1, 6), g.int(1, 6), 9));
    for (let r = 0; r < 4; r++) t.push(random(g, g.int(20, 120), g.int(20, 120), g.pick([10, 1000, MAX_V])));
    t.push(diagonal(MAX, MAX));
    t.push(snake(MAX, MAX));
    t.push(random(g, MAX, MAX, 50));
    t.push(random(g, 1, MAX, MAX_V));
    return t;
  },

  stress(g) {
    return random(g, g.int(1, 4), g.int(1, 4), 6);
  },

  scale(g, n) {
    const side = Math.max(1, Math.min(MAX, Math.round(Math.sqrt(n))));
    return random(g, side, side, 1000);
  },

  validate({ grid }) {
    const c = new Constraints().length(grid, 1, MAX, 'grid');
    const n = grid[0]?.length ?? 0;
    c.check(n >= 1 && n <= MAX, `1 <= n <= ${MAX}`);
    for (const row of grid) {
      c.check(row.length === n, 'all rows must have the same length');
      for (const v of row) c.intRange(v, 0, MAX_V, 'grid[r][c]');
    }
    return c.result();
  },
});
