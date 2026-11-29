import { Constraints, defineGenerator } from '../../src/core/gen';

type Input = { head: number[] };

const V = 1_000_000_000;
const MAX_N = 100_000;

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [
      { head: [] },
      { head: [42] },
      { head: [1, 2] },
      { head: [5, 5, 5] },
      { head: [V, -V, 0] },
      { head: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] },
    ];
    for (let r = 0; r < 10; r++) t.push({ head: g.ints(g.int(2, 50), -100, 100) });
    for (let r = 0; r < 4; r++) t.push({ head: g.ints(g.int(500, 5000), -V, V) });
    t.push({ head: Array.from({ length: MAX_N }, (_, i) => i) });
    t.push({ head: g.ints(MAX_N, -1000, 1000) });
    return t;
  },

  stress(g) {
    return { head: g.ints(g.int(0, 8), -10, 10) };
  },

  scale(g, n) {
    return { head: g.ints(n, -V, V) };
  },

  validate({ head }) {
    const c = new Constraints().length(head, 0, MAX_N, 'the list');
    for (const v of head) c.intRange(v, -V, V, 'Node.val');
    return c.result();
  },
});
