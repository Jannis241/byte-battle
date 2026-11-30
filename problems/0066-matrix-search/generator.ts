import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { matrix: number[][]; target: number };

const MAX_SIDE = 1000;
const MAX_CELLS = 100_000;
const V = 1_000_000_000;

function make(g: Gen, m: number, n: number, lo: number, hi: number): Input {
  const values = g.distinctInts(m * n, lo, hi).sort((a, b) => a - b);
  const matrix = Array.from({ length: m }, (_, r) => values.slice(r * n, (r + 1) * n));
  return { matrix, target: g.bool() ? g.pick(values) : g.int(lo, hi) };
}

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [
      { matrix: [[1]], target: 0 },
      { matrix: [[1]], target: 2 },
      { matrix: [[1, 3]], target: 3 },
      { matrix: [[1], [3]], target: 2 },
      { matrix: [[-V, -5], [0, V]], target: V },
      { matrix: [[1, 2, 3], [7, 8, 9]], target: 5 },
    ];
    for (let r = 0; r < 12; r++) t.push(make(g, g.int(1, 6), g.int(1, 6), -50, 50));
    for (let r = 0; r < 4; r++) t.push(make(g, g.int(10, 100), g.int(10, 100), -V, V));
    t.push(make(g, 1, MAX_SIDE, -V, V));
    t.push(make(g, MAX_SIDE, 1, -V, V));
    t.push(make(g, 316, 316, -V, V));
    t.push({ matrix: Array.from({ length: 200 }, (_, r) => Array.from({ length: 500 }, (_, c) => 2 * (r * 500 + c))), target: 2 * 77_777 + 1 });
    return t;
  },

  stress(g) {
    return make(g, g.int(1, 4), g.int(1, 4), -15, 15);
  },

  scale(g, n) {
    const side = Math.max(1, Math.min(316, Math.round(Math.sqrt(n))));
    return make(g, side, side, -V, V);
  },

  validate({ matrix, target }) {
    const c = new Constraints().length(matrix, 1, MAX_SIDE, 'matrix').intRange(target, -V, V, 'target');
    const n = matrix[0]?.length ?? 0;
    c.check(n >= 1 && n <= MAX_SIDE && matrix.length * n <= MAX_CELLS, 'invalid matrix size');
    const flat = matrix.flat();
    for (const row of matrix) c.check(row.length === n, 'all rows must have the same length');
    for (const x of flat) c.intRange(x, -V, V, 'matrix[i][j]');
    for (let i = 1; i < flat.length; i++) c.check(flat[i - 1]! < flat[i]!, 'the rows read one after another must be strictly increasing');
    return c.result();
  },
});
