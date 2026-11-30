import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { grid: number[][] };

const MAX_SIDE = 1000;
const MAX_CELLS = 100_000;
const V = 1000;

function grid(g: Gen, rows: number, cols: number, lo = -V, hi = V): number[][] {
  return g.array(rows, () => g.ints(cols, lo, hi));
}

/** Numbered cells make wrong orders easy to read in the result. */
function numbered(rows: number, cols: number): number[][] {
  return Array.from({ length: rows }, (_, r) => Array.from({ length: cols }, (_, c) => ((r * cols + c) % (2 * V + 1)) - V));
}

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [
      { grid: [[5]] },
      { grid: [[1, 2]] },
      { grid: [[1], [2]] },
      { grid: [[1, 2], [3, 4]] },
      { grid: [[1, 2, 3]] },
      { grid: [[1], [2], [3], [4]] },
      { grid: numbered(2, 5) },
      { grid: numbered(5, 2) },
      { grid: numbered(4, 4) },
      { grid: numbered(3, 6) },
      { grid: numbered(6, 3) },
      { grid: numbered(5, 5) },
    ];
    for (let r = 0; r < 10; r++) t.push({ grid: grid(g, g.int(1, 12), g.int(1, 12), -9, 9) });
    t.push({ grid: grid(g, 1, MAX_SIDE) });
    t.push({ grid: grid(g, MAX_SIDE, 1) });
    t.push({ grid: grid(g, 100, MAX_SIDE) });
    t.push({ grid: grid(g, MAX_SIDE, 100) });
    t.push({ grid: grid(g, 316, 316) });
    t.push({ grid: numbered(250, 400) });
    return t;
  },

  stress(g) {
    return { grid: grid(g, g.int(1, 6), g.int(1, 6), -9, 9) };
  },

  scale(g, n) {
    const side = Math.max(1, Math.round(Math.sqrt(Math.min(n, MAX_CELLS))));
    return { grid: grid(g, side, side) };
  },

  validate({ grid: rows }) {
    const c = new Constraints().length(rows, 1, MAX_SIDE, 'grid');
    const cols = rows[0]?.length ?? 0;
    c.check(cols >= 1 && cols <= MAX_SIDE, `every row must have between 1 and ${MAX_SIDE} cells`);
    c.check(rows.length * cols <= MAX_CELLS, `the grid may have at most ${MAX_CELLS} cells`);
    for (const row of rows) {
      c.check(row.length === cols, 'all rows must have the same length');
      for (const x of row) c.intRange(x, -V, V, 'grid[i][j]');
    }
    return c.result();
  },
});
