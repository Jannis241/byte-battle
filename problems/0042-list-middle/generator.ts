import { Constraints, defineGenerator } from '../../src/core/gen';

type Input = { head: number[] };

const MAX_N = 100_000;
const V = 1_000_000_000;

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [[1], [1, 2], [1, 2, 3], [1, 2, 3, 4], [-V, V], [5, 5, 5, 5, 5, 5]].map((head) => ({ head }));
    for (let r = 0; r < 14; r++) t.push({ head: g.ints(g.int(1, 30), -50, 50) });
    for (let r = 0; r < 4; r++) t.push({ head: g.ints(g.int(1000, 10_000), -V, V) });
    t.push({ head: Array.from({ length: MAX_N }, (_, i) => i) });
    t.push({ head: Array.from({ length: MAX_N - 1 }, (_, i) => -i) });
    return t;
  },

  stress(g) {
    return { head: g.ints(g.int(1, 9), -9, 9) };
  },

  scale(g, n) {
    return { head: g.ints(Math.max(1, Math.min(MAX_N, n)), -V, V) };
  },

  validate({ head }) {
    const c = new Constraints().length(head, 1, MAX_N, 'head');
    for (const v of head) c.intRange(v, -V, V, 'node.val');
    return c.result();
  },
});
