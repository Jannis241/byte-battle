import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { hops: number[] };

const MAX_N = 100_000;
const MAX_HOP = 100_000;

/** Mostly short hops with some zeros: sometimes passable, sometimes not. */
function terrain(g: Gen, n: number, maxHop: number, zeroShare: number): number[] {
  return g.array(n, () => (g.bool(zeroShare) ? 0 : g.int(1, maxHop)));
}

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [
      { hops: [0] },
      { hops: [1] },
      { hops: [0, 1] },
      { hops: [1, 0] },
      { hops: [2, 0, 0] },
      { hops: [1, 0, 1] },
      { hops: [1, 1, 1, 1] },
      { hops: [4, 0, 0, 0, 0] },
      { hops: [3, 0, 0, 0, 1] },
      { hops: [1, 2, 0, 1, 0, 2, 0] },
    ];
    for (let r = 0; r < 12; r++) t.push({ hops: terrain(g, g.int(1, 30), 3, 0.3) });
    for (let r = 0; r < 4; r++) t.push({ hops: terrain(g, g.int(1000, 20_000), 5, 0.35) });
    t.push({ hops: Array.from({ length: MAX_N }, () => MAX_HOP) });
    t.push({ hops: Array.from({ length: MAX_N }, () => 1) });
    t.push({ hops: Array.from({ length: MAX_N }, (_, i) => (i === MAX_N - 2 ? 0 : Math.max(0, MAX_N - 2 - i))) });
    t.push({ hops: Array.from({ length: MAX_N }, (_, i) => (i < MAX_N / 2 ? MAX_HOP : 0)) });
    t.push({ hops: terrain(g, MAX_N, 3, 0.3) });
    return t;
  },

  stress(g) {
    return { hops: terrain(g, g.int(1, 10), 3, 0.35) };
  },

  scale(g, n) {
    return { hops: Array.from({ length: Math.max(1, n) }, () => 1 + g.int(0, 1)) };
  },

  validate({ hops }) {
    const c = new Constraints().length(hops, 1, MAX_N, 'hops');
    for (const h of hops) c.intRange(h, 0, MAX_HOP, 'hops[i]');
    return c.result();
  },
});
