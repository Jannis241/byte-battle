import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { grid: number[][] };

const MAX = 200;

const random = (g: Gen, rows: number, cols: number, p: number): Input => ({ grid: Array.from({ length: rows }, () => Array.from({ length: cols }, () => (g.bool(p) ? 1 : 0))) });

/** A one-cell-wide snake: one huge island whose flood fill is very deep. */
function snake(rows: number, cols: number): Input {
  const grid = Array.from({ length: rows }, (_, r) => Array.from({ length: cols }, (_, c) => (r % 2 === 0 ? 1 : (r % 4 === 1 ? c === cols - 1 : c === 0) ? 1 : 0)));
  return { grid };
}

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [{ grid: [[0]] }, { grid: [[1]] }, { grid: [[1, 1], [1, 1]] }, { grid: [[1, 0], [0, 1]] }, { grid: [[0, 1, 0], [1, 1, 1], [0, 1, 0]] }];
    for (let r = 0; r < 10; r++) t.push(random(g, g.int(1, 8), g.int(1, 8), g.pick([0.3, 0.5, 0.7])));
    for (let r = 0; r < 4; r++) t.push(random(g, g.int(50, MAX), g.int(50, MAX), g.pick([0.4, 0.55, 0.6])));
    t.push(random(g, MAX, MAX, 1));
    t.push(random(g, MAX, MAX, 0.5));
    t.push(snake(MAX, MAX));
    t.push({ grid: Array.from({ length: MAX }, (_, r) => Array.from({ length: MAX }, (_, c) => (r + c) % 2)) });
    return t;
  },

  stress(g) {
    return random(g, g.int(1, 5), g.int(1, 5), g.pick([0.3, 0.6]));
  },

  scale(g, n) {
    const side = Math.max(1, Math.min(MAX, Math.round(Math.sqrt(n))));
    return random(g, side, side, 0.6);
  },

  validate({ grid }) {
    const c = new Constraints().length(grid, 1, MAX, 'rows');
    const cols = grid[0]?.length ?? 0;
    c.check(cols >= 1 && cols <= MAX && grid.every((row) => row.length === cols), `rows must have the same length (1 to ${MAX})`);
    c.check(grid.every((row) => row.every((x) => x === 0 || x === 1)), 'cells must be 0 or 1');
    return c.result();
  },
});
