import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { grid: number[][] };

const MAX = 100;

function grid(g: Gen, rows: number, cols: number, blocked: number, keepEnds = true): number[][] {
  const out = g.array(rows, () => g.array(cols, () => (g.bool(blocked) ? 1 : 0)));
  if (keepEnds) {
    out[0]![0] = 0;
    out[rows - 1]![cols - 1] = 0;
  }
  return out;
}

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [
      { grid: [[0]] },
      { grid: [[1]] },
      { grid: [[0, 0]] },
      { grid: [[0], [0]] },
      { grid: [[0, 1]] },
      { grid: [[1, 0], [0, 0]] },
      { grid: [[0, 0], [0, 1]] },
      { grid: [[0, 0, 0], [1, 1, 0], [0, 0, 0]] },
      { grid: [[0, 1, 0], [0, 1, 0], [0, 1, 0]] },
    ];
    for (let r = 0; r < 12; r++) t.push({ grid: grid(g, g.int(1, 8), g.int(1, 8), 0.2) });
    t.push({ grid: grid(g, 18, 18, 0) });
    t.push({ grid: grid(g, 30, 30, 0) });
    t.push({ grid: grid(g, MAX, MAX, 0) });
    t.push({ grid: grid(g, MAX, MAX, 0.05) });
    t.push({ grid: grid(g, MAX, MAX, 0.3) });
    t.push({ grid: grid(g, 1, MAX, 0) });
    t.push({ grid: grid(g, MAX, 1, 0) });
    t.push({ grid: grid(g, MAX, MAX, 0.1, false) });
    return t;
  },

  stress(g) {
    return { grid: grid(g, g.int(1, 5), g.int(1, 5), 0.25, g.bool(0.8)) };
  },

  scale(g, n) {
    const side = Math.max(1, Math.min(MAX, Math.round(Math.sqrt(n))));
    return { grid: grid(g, side, side, 0.05) };
  },

  validate({ grid: rows }) {
    const c = new Constraints().length(rows, 1, MAX, 'grid');
    const cols = rows[0]?.length ?? 0;
    c.check(cols >= 1 && cols <= MAX, `every row must have between 1 and ${MAX} cells`);
    for (const row of rows) {
      c.check(row.length === cols, 'all rows must have the same length');
      for (const x of row) c.check(x === 0 || x === 1, 'cells must be 0 or 1');
    }
    return c.result();
  },
});
