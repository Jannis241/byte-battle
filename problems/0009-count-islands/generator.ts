import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { grid: string[][] };

const MAX = 300;

function random(g: Gen, rows: number, cols: number, land: number): string[][] {
  return g.array(rows, () => g.array(cols, () => (g.bool(land) ? '1' : '0')));
}

/** One winding island: rows of land connected alternately at the right and left end. */
function snake(rows: number, cols: number): string[][] {
  return Array.from({ length: rows }, (_, r) =>
    Array.from({ length: cols }, (_, c) => {
      if (r % 2 === 0) return '1';
      const connectRight = r % 4 === 1;
      return (connectRight ? c === cols - 1 : c === 0) ? '1' : '0';
    }),
  );
}

function checkerboard(rows: number, cols: number): string[][] {
  return Array.from({ length: rows }, (_, r) => Array.from({ length: cols }, (_, c) => ((r + c) % 2 === 0 ? '1' : '0')));
}

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [
      { grid: [['1']] },
      { grid: [['0', '0'], ['0', '0']] },
      { grid: [['1', '1'], ['1', '1']] },
      { grid: [['1', '0', '1', '0', '1']] },
      { grid: [['1'], ['1'], ['0'], ['1']] },
      { grid: [['0', '1', '0'], ['1', '1', '1'], ['0', '1', '0']] },
      { grid: checkerboard(7, 9) },
      { grid: snake(9, 11) },
    ];
    for (let r = 0; r < 10; r++) t.push({ grid: random(g, g.int(1, 12), g.int(1, 12), g.pick([0.3, 0.5, 0.7])) });
    for (let r = 0; r < 4; r++) t.push({ grid: random(g, g.int(30, 150), g.int(30, 150), g.pick([0.4, 0.55, 0.6])) });
    t.push({ grid: random(g, MAX, MAX, 0.5) });
    t.push({ grid: random(g, MAX, MAX, 1) });
    t.push({ grid: snake(MAX, MAX) });
    t.push({ grid: checkerboard(MAX, MAX) });
    t.push({ grid: random(g, 1, MAX, 0.5) });
    t.push({ grid: random(g, MAX, 1, 0.5) });
    return t;
  },

  stress(g) {
    return { grid: random(g, g.int(1, 6), g.int(1, 6), g.pick([0.3, 0.5, 0.7])) };
  },

  scale(g, n) {
    const side = Math.max(1, Math.min(MAX, Math.round(Math.sqrt(n))));
    return { grid: random(g, side, side, 0.55) };
  },

  validate({ grid }) {
    const c = new Constraints().length(grid, 1, MAX, 'grid');
    const cols = grid[0]?.length ?? 0;
    c.check(cols >= 1 && cols <= MAX, `every row must have between 1 and ${MAX} cells`);
    for (const row of grid) {
      c.check(row.length === cols, 'all rows must have the same length');
      c.check(row.every((x) => x === '0' || x === '1'), "cells must be '0' or '1'");
    }
    return c.result();
  },
});
