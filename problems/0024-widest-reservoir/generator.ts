import { Constraints, defineGenerator } from '../../src/core/gen';

type Input = { walls: number[] };

const MAX_N = 100_000;
const H = 10_000;

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [
      { walls: [0, 0] },
      { walls: [1, 1] },
      { walls: [H, H] },
      { walls: [0, H] },
      { walls: [1, 2, 1] },
      { walls: [1, 8, 6, 2, 5, 4, 8, 3, 7] },
      { walls: [4, 3, 2, 1, 4] },
      { walls: [1, 2, 4, 3] },
      { walls: [2, 3, 10, 5, 7, 8, 9] },
    ];
    for (let r = 0; r < 12; r++) t.push({ walls: g.ints(g.int(2, 40), 0, 20) });
    for (let r = 0; r < 4; r++) t.push({ walls: g.ints(g.int(1000, 20_000), 0, H) });
    t.push({ walls: Array.from({ length: MAX_N }, () => H) });
    t.push({ walls: Array.from({ length: MAX_N }, (_, i) => Math.min(H, i)) });
    t.push({ walls: Array.from({ length: MAX_N }, (_, i) => (i === 0 || i === MAX_N - 1 ? 1 : 0)) });
    t.push({ walls: Array.from({ length: MAX_N }, (_, i) => (i === MAX_N / 2 || i === MAX_N / 2 + 1 ? H : 1)) });
    t.push({ walls: g.ints(MAX_N, 0, H) });
    return t;
  },

  stress(g) {
    return { walls: g.ints(g.int(2, 10), 0, 9) };
  },

  scale(g, n) {
    return { walls: g.ints(Math.max(2, n), 0, H) };
  },

  validate({ walls }) {
    const c = new Constraints().length(walls, 2, MAX_N, 'walls');
    for (const h of walls) c.intRange(h, 0, H, 'walls[i]');
    return c.result();
  },
});
