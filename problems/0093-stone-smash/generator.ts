import { Constraints, defineGenerator } from '../../src/core/gen';

type Input = { stones: number[] };

const MAX_N = 100_000;
const V = 1_000_000_000;

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [[1], [1, 1], [2, 1], [1, 1, 1], [10, 4, 4, 2], [V, V, 1], [9, 3, 3, 3]].map((stones) => ({ stones }));
    for (let r = 0; r < 12; r++) t.push({ stones: g.ints(g.int(2, 20), 1, 10) });
    for (let r = 0; r < 4; r++) t.push({ stones: g.ints(g.int(1000, 20_000), 1, V) });
    t.push({ stones: g.ints(MAX_N, 1, V) });
    t.push({ stones: g.ints(MAX_N, 1, 1000) });
    t.push({ stones: Array.from({ length: MAX_N - 1 }, () => 7) });
    t.push({ stones: Array.from({ length: MAX_N }, (_, i) => i + 1) });
    return t;
  },

  stress(g) {
    return { stones: g.ints(g.int(1, 8), 1, 9) };
  },

  scale(g, n) {
    return { stones: g.ints(Math.max(1, Math.min(MAX_N, n)), 1, V) };
  },

  validate({ stones }) {
    const c = new Constraints().length(stones, 1, MAX_N, 'stones');
    for (const s of stones) c.intRange(s, 1, V, 'stones[i]');
    return c.result();
  },
});
