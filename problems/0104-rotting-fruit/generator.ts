import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { grid: number[][] };

const MAX = 200;

function random(g: Gen, rows: number, cols: number, pEmpty: number, pRotten: number): Input {
  return {
    grid: Array.from({ length: rows }, () =>
      Array.from({ length: cols }, () => {
        const x = g.float();
        return x < pEmpty ? 0 : x < pEmpty + pRotten ? 2 : 1;
      }),
    ),
  };
}

/** A one-cell-wide winding chain of fruit, rotten at one end: about rows · cols / 2 minutes. */
function snake(rows: number, cols: number): Input {
  const grid: number[][] = Array.from({ length: rows }, (_, r) => Array.from({ length: cols }, (_, c) => (r % 2 === 0 ? 1 : (r % 4 === 1 ? c === cols - 1 : c === 0) ? 1 : 0)));
  grid[0]![0] = 2;
  return { grid };
}

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [{ grid: [[0]] }, { grid: [[1]] }, { grid: [[2]] }, { grid: [[2, 1]] }, { grid: [[1, 0, 2]] }, { grid: [[2, 1, 1, 1, 2]] }];
    for (let r = 0; r < 10; r++) t.push(random(g, g.int(1, 6), g.int(1, 6), 0.2, g.pick([0.05, 0.15, 0.3])));
    for (let r = 0; r < 4; r++) t.push(random(g, g.int(50, MAX), g.int(50, MAX), 0.1, 0.001));
    t.push(snake(MAX, MAX));
    t.push(random(g, MAX, MAX, 0, 0.0001));
    const one = Array.from({ length: MAX }, () => Array.from({ length: MAX }, () => 1));
    one[MAX - 1]![MAX - 1] = 2;
    t.push({ grid: one });
    return t;
  },

  stress(g) {
    return random(g, g.int(1, 5), g.int(1, 5), 0.2, 0.15);
  },

  scale(g, n) {
    const side = Math.max(1, Math.min(MAX, Math.round(Math.sqrt(n))));
    return random(g, side, side, 0.1, 0.001);
  },

  validate({ grid }) {
    const c = new Constraints().length(grid, 1, MAX, 'rows');
    const cols = grid[0]?.length ?? 0;
    c.check(cols >= 1 && cols <= MAX && grid.every((row) => row.length === cols), `rows must have the same length (1 to ${MAX})`);
    c.check(grid.every((row) => row.every((x) => x === 0 || x === 1 || x === 2)), 'cells must be 0, 1 or 2');
    return c.result();
  },
});
