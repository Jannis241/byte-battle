import { Constraints, defineGenerator } from '../../src/core/gen';

type Input = { head: number[] };

const MAX_N = 50_000;

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [[1], [1, 2], [1, 2, 3], [5, 5, 5, 5], [1000, 1, 1000, 1, 1000]].map((head) => ({ head }));
    for (let r = 0; r < 14; r++) t.push({ head: g.ints(g.int(1, 25), 1, 9) });
    for (let r = 0; r < 4; r++) t.push({ head: g.ints(g.int(1000, 10_000), 1, 1000) });
    t.push({ head: Array.from({ length: MAX_N }, (_, i) => (i % 1000) + 1) });
    t.push({ head: g.ints(MAX_N - 1, 1, 1000) });
    return t;
  },

  stress(g) {
    return { head: g.ints(g.int(1, 9), 1, 9) };
  },

  scale(g, n) {
    return { head: g.ints(Math.max(1, Math.min(MAX_N, n)), 1, 1000) };
  },

  validate({ head }) {
    const c = new Constraints().length(head, 1, MAX_N, 'head');
    for (const v of head) c.intRange(v, 1, 1000, 'node.val');
    return c.result();
  },
});
