import { Constraints, defineGenerator } from '../../src/core/gen';

type Input = { root: (number | null)[] };

const MAX_N = 10_000;
const V = 100;

export default defineGenerator<Input>({
  tests(g) {
    const val = () => g.int(-V, V);
    const t: Input[] = [
      { root: [] },
      { root: [0] },
      { root: [1, 2] },
      { root: [1, null, 2] },
      { root: [1, 2, 3] },
      { root: [-100, null, 100, 7] },
      { root: g.tree(15, val, 'complete') },
      { root: g.tree(16, val, 'complete') },
    ];
    for (let r = 0; r < 12; r++) t.push({ root: g.tree(g.int(2, 60), val) });
    for (let r = 0; r < 4; r++) t.push({ root: g.tree(g.int(500, 3000), val) });
    t.push({ root: g.tree(MAX_N, val, 'left') });
    t.push({ root: g.tree(MAX_N, val, 'right') });
    t.push({ root: g.tree(MAX_N, val, 'complete') });
    t.push({ root: g.tree(MAX_N, val) });
    return t;
  },

  stress(g) {
    return { root: g.tree(g.int(0, 12), () => g.int(-5, 5), g.pick(['random', 'random', 'left', 'right', 'complete'] as const)) };
  },

  scale(g, n) {
    return { root: g.tree(n, () => g.int(-V, V)) };
  },

  validate({ root }) {
    const values = root.filter((x): x is number => x !== null);
    const c = new Constraints().check(values.length <= MAX_N, `the tree may have at most ${MAX_N} nodes`);
    for (const v of values) c.intRange(v, -V, V, 'Node.val');
    return c.result();
  },
});
