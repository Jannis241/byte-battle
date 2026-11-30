import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { root: (number | null)[] };

const MAX_N = 30_000;
const V = 1000;

const tree = (g: Gen, n: number, lo: number, hi: number, shape: 'random' | 'left' | 'right' | 'complete' = 'random'): Input => ({ root: g.tree(n, () => g.int(lo, hi), shape) });

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [
      { root: [5] },
      { root: [-V] },
      { root: [-1, -2, -3] },
      { root: [2, -1] },
      { root: [-2, 1] },
      { root: [1, -2, 3] },
      { root: [5, 4, 8, 11, null, 13, 4, 7, 2, null, null, null, 1] },
    ];
    for (let r = 0; r < 12; r++) t.push(tree(g, g.int(2, 40), -10, 10));
    for (let r = 0; r < 4; r++) t.push(tree(g, g.int(1000, 5000), -V, V));
    t.push(tree(g, MAX_N, -V, V, 'left'));
    t.push(tree(g, MAX_N, -5, V, 'right'));
    t.push(tree(g, MAX_N, -V, -1, 'complete'));
    t.push(tree(g, MAX_N, -V, V));
    return t;
  },

  stress(g) {
    return tree(g, g.int(1, 12), -6, 6, g.pick(['random', 'random', 'left', 'right', 'complete'] as const));
  },

  scale(g, n) {
    return tree(g, Math.max(1, Math.min(MAX_N, n)), -V, V);
  },

  validate({ root }) {
    const values = root.filter((x): x is number => x !== null);
    const c = new Constraints().check(values.length >= 1 && values.length <= MAX_N, `the tree must have 1 to ${MAX_N} nodes`);
    for (const v of values) c.intRange(v, -V, V, 'node.val');
    return c.result();
  },
});
