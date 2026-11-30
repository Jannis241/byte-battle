import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { points: number[][]; k: number };

const MAX_N = 10_000;
const V = 10_000;

const dist = (p: number[]) => p[0]! * p[0]! + p[1]! * p[1]!;

/** Choose k so that the k-th and (k+1)-th distances differ (unique answer). */
function make(g: Gen, n: number, lo: number, hi: number, k = g.int(1, n)): Input {
  const points = Array.from({ length: n }, () => [g.int(lo, hi), g.int(lo, hi)]);
  const d = points.map(dist).sort((a, b) => a - b);
  let kk = k;
  while (kk < n && d[kk - 1] === d[kk]) kk--;
  if (kk === 0) kk = n;
  return { points, k: kk };
}

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [
      { points: [[0, 0]], k: 1 },
      { points: [[1, 1], [2, 2]], k: 1 },
      { points: [[2, 2], [1, 1]], k: 1 },
      { points: [[1, 0], [0, 1], [-1, 0], [0, -1]], k: 4 },
      { points: [[V, V], [-V, -V], [0, 0]], k: 1 },
      { points: [[3, 4], [5, 0], [1, 1]], k: 1 },
    ];
    for (let r = 0; r < 12; r++) t.push(make(g, g.int(1, 20), -5, 5));
    for (let r = 0; r < 4; r++) t.push(make(g, g.int(1000, 5000), -V, V));
    t.push(make(g, MAX_N, -V, V, 1));
    t.push(make(g, MAX_N, -V, V, 10));
    t.push(make(g, MAX_N, -V, V, MAX_N / 2));
    t.push(make(g, MAX_N, -V, V, MAX_N));
    return t;
  },

  stress(g) {
    return make(g, g.int(1, 8), -3, 3);
  },

  scale(g, n) {
    return make(g, Math.max(1, Math.min(MAX_N, n)), -V, V, 10);
  },

  validate({ points, k }) {
    const c = new Constraints().length(points, 1, MAX_N, 'points').intRange(k, 1, points.length, 'k');
    for (const p of points) {
      c.check(p.length === 2, 'every point has two coordinates');
      for (const v of p) c.intRange(v, -V, V, 'coordinate');
    }
    const d = points.map(dist).sort((a, b) => a - b);
    c.check(k === points.length || d[k - 1]! < d[k]!, 'the answer must be unique');
    return c.result();
  },
});
