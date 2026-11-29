import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { heights: number[] };

const V = 1_000_000_000;
const MAX_N = 100_000;

/** Rises to a random peak and falls again, with noise: lots of water pockets. */
function mountain(g: Gen, n: number, max: number): number[] {
  const peak = g.int(0, n - 1);
  return g.array(n, (i) => {
    const base = i <= peak ? (i / Math.max(1, peak)) * max : ((n - 1 - i) / Math.max(1, n - 1 - peak)) * max;
    return Math.max(0, Math.min(max, Math.round(base * (0.5 + g.float() * 0.5))));
  });
}

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [
      { heights: [0] },
      { heights: [7] },
      { heights: [2, 0, 2] },
      { heights: [1, 2, 3, 4, 5] },
      { heights: [5, 4, 3, 2, 1] },
      { heights: [0, 0, 0] },
      { heights: [4, 1, 4, 1, 4] },
      { heights: [V, 0, V] },
      { heights: [V, 0, 0, 0, V - 1] },
      { heights: [2, 5, 1, 5, 2] },
    ];
    for (let r = 0; r < 10; r++) t.push({ heights: g.ints(g.int(2, 40), 0, 10) });
    for (let r = 0; r < 4; r++) t.push({ heights: mountain(g, g.int(500, 5000), g.pick([100, 10_000, V])) });
    t.push({ heights: [V, ...Array.from({ length: MAX_N - 2 }, () => 0), V] });
    t.push({ heights: g.ints(MAX_N, 0, V) });
    t.push({ heights: mountain(g, MAX_N, 100_000) });
    return t;
  },

  stress(g) {
    return { heights: g.ints(g.int(1, 8), 0, 5) };
  },

  scale(g, n) {
    return { heights: g.ints(Math.max(1, n), 0, V) };
  },

  validate({ heights }) {
    const c = new Constraints().length(heights, 1, MAX_N, 'heights');
    for (const h of heights) c.intRange(h, 0, V, 'heights[i]');
    return c.result();
  },
});
