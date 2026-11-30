import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { grid: number[][] };

const MAX_N = 200;

function toGrid(n: number, values: number[]): number[][] {
  return Array.from({ length: n }, (_, r) => values.slice(r * n, (r + 1) * n));
}

function random(g: Gen, n: number): Input {
  return { grid: toGrid(n, g.shuffle(Array.from({ length: n * n }, (_, i) => i))) };
}

/** A low winding corridor through high walls: the answer is late and the route is long. */
function corridor(g: Gen, n: number): Input {
  const path: number[] = [];
  const onPath = new Array<boolean>(n * n).fill(false);
  for (let r = 0; r < n; r += 2) {
    const cols = Array.from({ length: n }, (_, c) => ((r / 2) % 2 === 0 ? c : n - 1 - c));
    for (const c of cols) path.push(r * n + c);
    if (r + 1 < n) path.push((r + 1) * n + ((r / 2) % 2 === 0 ? n - 1 : 0));
  }
  if (n % 2 === 0) for (let c = n - 1; c >= 0; c--) if (!path.includes((n - 1) * n + c)) path.push((n - 1) * n + c);
  const values = new Array<number>(n * n);
  let next = 0;
  for (const cell of path) {
    if (!onPath[cell]) {
      onPath[cell] = true;
      values[cell] = next++;
    }
  }
  const rest = g.shuffle(Array.from({ length: n * n - next }, (_, i) => next + i));
  let k = 0;
  for (let cell = 0; cell < n * n; cell++) if (!onPath[cell]) values[cell] = rest[k++]!;
  return { grid: toGrid(n, values) };
}

function isPermutation(grid: number[][]): boolean {
  const n = grid.length;
  const seen = new Array<boolean>(n * n).fill(false);
  for (const row of grid) {
    if (row.length !== n) return false;
    for (const v of row) {
      if (!Number.isInteger(v) || v < 0 || v >= n * n || seen[v]) return false;
      seen[v] = true;
    }
  }
  return true;
}

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [
      [[0]],
      [[0, 1], [2, 3]],
      [[3, 2], [1, 0]],
      [[0, 3], [2, 1]],
      [[8, 1, 2], [7, 0, 3], [6, 5, 4]],
      [[0, 8, 7], [1, 6, 5], [2, 3, 4]],
    ].map((grid) => ({ grid }));
    for (let r = 0; r < 12; r++) t.push(random(g, g.int(1, 6)));
    for (let r = 0; r < 3; r++) t.push(random(g, g.int(30, 120)));
    t.push(corridor(g, 61));
    t.push(random(g, MAX_N));
    t.push(corridor(g, MAX_N));
    return t;
  },

  stress(g) {
    return g.bool(0.2) ? corridor(g, g.int(1, 5)) : random(g, g.int(1, 5));
  },

  scale(g, n) {
    return random(g, Math.max(1, Math.min(MAX_N, Math.round(Math.sqrt(n)))));
  },

  validate({ grid }) {
    return new Constraints()
      .length(grid, 1, MAX_N, 'grid')
      .check(isPermutation(grid), 'grid must be n × n and hold a permutation of 0 … n² − 1')
      .result();
  },
});
