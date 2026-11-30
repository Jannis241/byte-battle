import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { heights: number[] };

const MAX_N = 100_000;
const H = 10_000;

/** Skyline-like: random walks of heights with occasional jumps. */
function skyline(g: Gen, n: number, maxH: number): Input {
  let h = g.int(0, maxH);
  return {
    heights: g.array(n, () => {
      h = g.bool(0.05) ? g.int(0, maxH) : Math.max(0, Math.min(maxH, h + g.int(-3, 3)));
      return h;
    }),
  };
}

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [[0], [H], [1, 1], [2, 1, 2], [4, 2, 0, 3, 2, 5], [6, 2, 5, 4, 5, 1, 6], [1, 2, 3, 4, 5], [5, 4, 3, 2, 1]].map((heights) => ({ heights }));
    for (let r = 0; r < 12; r++) t.push({ heights: g.ints(g.int(1, 25), 0, 8) });
    for (let r = 0; r < 4; r++) t.push(skyline(g, g.int(1000, 20_000), H));
    t.push({ heights: Array.from({ length: MAX_N }, () => H) });
    t.push({ heights: Array.from({ length: MAX_N }, (_, i) => Math.floor(i / 10)) });
    t.push({ heights: Array.from({ length: MAX_N }, (_, i) => (i % 2 ? 1 : 2)) });
    t.push(skyline(g, MAX_N, H));
    return t;
  },

  stress(g) {
    return { heights: g.ints(g.int(1, 10), 0, 6) };
  },

  scale(g, n) {
    return skyline(g, Math.max(1, Math.min(MAX_N, n)), H);
  },

  validate({ heights }) {
    const c = new Constraints().length(heights, 1, MAX_N, 'heights');
    for (const h of heights) c.intRange(h, 0, H, 'heights[i]');
    return c.result();
  },
});
