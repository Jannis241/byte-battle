import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { n: number; flights: number[][]; src: number; dst: number; k: number };

const MAX_N = 100;
const MAX_P = 10_000;

/** m distinct random flights. */
function random(g: Gen, n: number, m: number, maxP: number, k: number): Input {
  const all: number[][] = [];
  for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) if (a !== b) all.push([a, b]);
  const flights = g.shuffle(all).slice(0, Math.min(m, all.length)).map(([a, b]) => [a!, b!, g.int(1, maxP)]);
  const src = g.int(0, n - 1);
  let dst = g.int(0, n - 2);
  if (dst >= src) dst++;
  return { n, flights, src, dst, k: Math.min(k, n - 1) };
}

/** A cheap chain 0 → 1 → … → n-1 plus expensive shortcuts: more stops are cheaper. */
function chain(g: Gen, n: number, k: number): Input {
  const flights: number[][] = [];
  for (let v = 0; v + 1 < n; v++) flights.push([v, v + 1, g.int(1, 10)]);
  for (let v = 0; v + 2 < n; v++) for (let w = v + 2; w < n; w += g.int(1, 5)) flights.push([v, w, g.int(10 * (w - v), MAX_P)]);
  return { n, flights: g.shuffle(flights), src: 0, dst: n - 1, k };
}

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [
      { n: 2, flights: [], src: 0, dst: 1, k: 0 },
      { n: 2, flights: [[0, 1, 7]], src: 0, dst: 1, k: 0 },
      { n: 2, flights: [[1, 0, 7]], src: 0, dst: 1, k: 1 },
      { n: 3, flights: [[0, 1, 1], [1, 2, 1]], src: 0, dst: 2, k: 0 },
      { n: 3, flights: [[0, 1, 1], [1, 2, 1], [0, 2, 5]], src: 0, dst: 2, k: 2 },
      { n: 4, flights: [[0, 1, 1], [0, 2, 5], [1, 2, 1], [2, 3, 1]], src: 0, dst: 3, k: 1 },
      { n: 5, flights: [[0, 1, 5], [1, 2, 5], [0, 3, 2], [3, 1, 2], [1, 4, 1]], src: 0, dst: 4, k: 1 },
    ];
    for (let r = 0; r < 12; r++) {
      const n = g.int(2, 7);
      t.push(random(g, n, g.int(0, n * (n - 1)), 20, g.int(0, n - 1)));
    }
    for (let r = 0; r < 4; r++) t.push(random(g, g.int(30, MAX_N), g.int(100, 3000), MAX_P, g.int(0, 30)));
    t.push(chain(g, MAX_N, MAX_N - 1));
    t.push(chain(g, MAX_N, 50));
    t.push(random(g, MAX_N, MAX_N * (MAX_N - 1), MAX_P, MAX_N - 1));
    t.push(random(g, MAX_N, MAX_N * (MAX_N - 1), 100, 3));
    return t;
  },

  stress(g) {
    const n = g.int(2, 6);
    return random(g, n, g.int(0, n * (n - 1)), 10, g.int(0, n - 1));
  },

  scale(g, n) {
    const size = Math.max(2, Math.min(MAX_N, n));
    return random(g, size, size * (size - 1), MAX_P, size - 1);
  },

  validate({ n, flights, src, dst, k }) {
    const c = new Constraints().intRange(n, 2, MAX_N, 'n').length(flights, 0, n * (n - 1), 'flights');
    const seen = new Set<number>();
    for (const f of flights) {
      c.check(f.length === 3, 'every flight must be [from, to, price]');
      c.intRange(f[0]!, 0, n - 1, 'from').intRange(f[1]!, 0, n - 1, 'to').intRange(f[2]!, 1, MAX_P, 'price');
      c.check(f[0] !== f[1], 'from != to');
      seen.add(f[0]! * n + f[1]!);
    }
    c.check(seen.size === flights.length, 'at most one flight between two cities');
    c.intRange(src, 0, n - 1, 'src').intRange(dst, 0, n - 1, 'dst').intRange(k, 0, n - 1, 'k');
    c.check(src !== dst, 'src != dst');
    return c.result();
  },
});
