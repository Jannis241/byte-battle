import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { temps: number[] };

const MAX_N = 100_000;

/** A random walk within -50..50 – looks like real weather. */
function weather(g: Gen, n: number): number[] {
  let t = g.int(-10, 30);
  return g.array(n, () => {
    t = Math.max(-50, Math.min(50, t + g.int(-4, 4)));
    return t;
  });
}

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [
      { temps: [20] },
      { temps: [1, 2] },
      { temps: [2, 1] },
      { temps: [7, 7, 7, 7] },
      { temps: [-50, 50, -50, 50] },
      { temps: [3, 1, 2, 4] },
      { temps: [5, 3, 4, 2, 6, 1, 7] },
    ];
    for (let r = 0; r < 10; r++) t.push({ temps: g.ints(g.int(2, 40), -5, 5) });
    for (let r = 0; r < 4; r++) t.push({ temps: weather(g, g.int(1000, 10_000)) });
    t.push({ temps: Array.from({ length: MAX_N }, () => 50) });
    t.push({ temps: Array.from({ length: MAX_N }, (_, i) => 50 - Math.floor(i / 1000)) });
    t.push({ temps: weather(g, MAX_N) });
    t.push({ temps: g.ints(MAX_N, -50, 50) });
    return t;
  },

  stress(g) {
    return { temps: g.ints(g.int(1, 10), -3, 3) };
  },

  scale(g, n) {
    return { temps: weather(g, Math.max(1, n)) };
  },

  validate({ temps }) {
    const c = new Constraints().length(temps, 1, MAX_N, 'temps');
    for (const x of temps) c.intRange(x, -50, 50, 'temps[i]');
    return c.result();
  },
});
