import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { gains: number[] };

const MAX_N = 100_000;
const V = 10_000;

/** A noisy trend: stretches of mostly positive or mostly negative days. */
function market(g: Gen, n: number): number[] {
  let bias = 0;
  return g.array(n, () => {
    if (g.bool(0.01)) bias = g.int(-3000, 3000);
    return Math.max(-V, Math.min(V, bias + g.int(-4000, 4000)));
  });
}

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [
      { gains: [0] },
      { gains: [-V] },
      { gains: [V] },
      { gains: [1, -1] },
      { gains: [-1, 1] },
      { gains: [-3, -1, -2] },
      { gains: [2, -1, 2, -1, 2] },
      { gains: [5, -10, 5] },
      { gains: [-1, 0, -1] },
    ];
    for (let r = 0; r < 12; r++) t.push({ gains: g.ints(g.int(1, 30), -10, 10) });
    for (let r = 0; r < 4; r++) t.push({ gains: market(g, g.int(1000, 20_000)) });
    t.push({ gains: Array.from({ length: MAX_N }, () => V) });
    t.push({ gains: Array.from({ length: MAX_N }, () => -V) });
    t.push({ gains: Array.from({ length: MAX_N }, (_, i) => (i % 2 ? -V : V - 1)) });
    t.push({ gains: market(g, MAX_N) });
    return t;
  },

  stress(g) {
    return { gains: g.ints(g.int(1, 10), -6, 6) };
  },

  scale(g, n) {
    return { gains: market(g, Math.max(1, Math.min(MAX_N, n))) };
  },

  validate({ gains }) {
    const c = new Constraints().length(gains, 1, MAX_N, 'gains');
    for (const x of gains) c.intRange(x, -V, V, 'gains[i]');
    return c.result();
  },
});
