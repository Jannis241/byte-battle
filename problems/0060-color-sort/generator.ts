import { Constraints, defineGenerator } from '../../src/core/gen';

type Input = { colors: number[] };

const MAX_N = 100_000;

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [[0], [1], [2], [2, 0], [1, 0], [2, 1, 0], [0, 1, 2], [2, 2, 2, 0, 0], [1, 2, 0, 1, 2, 0, 1]].map((colors) => ({ colors }));
    for (let r = 0; r < 12; r++) t.push({ colors: g.ints(g.int(1, 30), 0, 2) });
    for (let r = 0; r < 4; r++) t.push({ colors: g.ints(g.int(1000, 20_000), 0, 2) });
    t.push({ colors: g.ints(MAX_N, 0, 2) });
    t.push({ colors: Array.from({ length: MAX_N }, (_, i) => 2 - Math.floor((i * 3) / MAX_N)) });
    t.push({ colors: Array.from({ length: MAX_N }, (_, i) => (i % 2 ? 2 : 0)) });
    return t;
  },

  stress(g) {
    return { colors: g.ints(g.int(1, 10), 0, 2) };
  },

  scale(g, n) {
    return { colors: g.ints(Math.max(1, Math.min(MAX_N, n)), 0, 2) };
  },

  validate({ colors }) {
    const c = new Constraints().length(colors, 1, MAX_N, 'colors');
    for (const x of colors) c.intRange(x, 0, 2, 'colors[i]');
    return c.result();
  },
});
