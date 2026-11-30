import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { points: number[][] };

const MAX_N = 1000;
const LIM = 1_000_000;
const SIDE = 1_000_000;

/** n distinct points inside the square [lo, lo + side]². */
function make(g: Gen, n: number, lo: number, side: number): Input {
  const seen = new Set<string>();
  const points: number[][] = [];
  while (points.length < n) {
    const p = [lo + g.int(0, side), lo + g.int(0, side)];
    const key = `${p[0]},${p[1]}`;
    if (!seen.has(key)) {
      seen.add(key);
      points.push(p);
    }
  }
  return { points };
}

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [
      [[5, 5]],
      [[0, 0], [1, 1]],
      [[0, 0], [0, 3], [0, 1]],
      [[-1, -1], [1, 1], [-1, 1], [1, -1]],
      [[0, 0], [1, 0], [10, 0], [11, 0]],
      [[-1_000_000, -1_000_000], [0, 0]],
    ].map((points) => ({ points }));
    for (let r = 0; r < 12; r++) t.push(make(g, g.int(1, 10), -5, 10));
    for (let r = 0; r < 4; r++) t.push(make(g, g.int(100, 600), -SIDE / 2, SIDE));
    t.push(make(g, MAX_N, -LIM, SIDE));
    t.push(make(g, MAX_N, 0, SIDE));
    t.push(make(g, MAX_N, 0, 40));
    t.push({ points: Array.from({ length: MAX_N }, (_, i) => [i * 1000, (i * 7919) % SIDE]) });
    return t;
  },

  stress(g) {
    return make(g, g.int(1, 8), -4, 8);
  },

  scale(g, n) {
    return make(g, Math.max(1, Math.min(MAX_N, n)), 0, SIDE);
  },

  validate({ points }) {
    const c = new Constraints().length(points, 1, MAX_N, 'points');
    const seen = new Set<string>();
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const p of points) {
      c.check(p.length === 2, 'every point must be [x, y]');
      c.intRange(p[0]!, -LIM, LIM, 'x').intRange(p[1]!, -LIM, LIM, 'y');
      seen.add(`${p[0]},${p[1]}`);
      minX = Math.min(minX, p[0]!); maxX = Math.max(maxX, p[0]!);
      minY = Math.min(minY, p[1]!); maxY = Math.max(maxY, p[1]!);
    }
    c.check(seen.size === points.length, 'points must be distinct');
    c.check(maxX - minX <= SIDE && maxY - minY <= SIDE, `points must fit into a square of side ${SIDE}`);
    return c.result();
  },
});
