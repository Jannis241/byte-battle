import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { root: (number | null)[] };

const MAX_N = 10_000;
const V = 10_000;

const tree = (g: Gen, n: number, lo: number, hi: number, shape: 'random' | 'left' | 'right' | 'complete' = 'random'): Input => ({ root: g.tree(n, () => g.int(lo, hi), shape) });

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [{ root: [1] }, { root: [-V] }, { root: [2, 2, 2] }, { root: [5, 4, 6] }, { root: [1, 2, 3, 4, 5, 6, 7] }, { root: [7, 6, 5, 4, 3, 2, 1] }];
    for (let r = 0; r < 12; r++) t.push(tree(g, g.int(2, 40), -5, 5));
    for (let r = 0; r < 4; r++) t.push(tree(g, g.int(500, 3000), -V, V));
    t.push({ root: g.tree(MAX_N, (i) => i - V / 2, 'left') });
    t.push({ root: g.tree(MAX_N, (i) => V / 2 - i, 'right') });
    t.push(tree(g, MAX_N, -V, V, 'complete'));
    t.push(tree(g, MAX_N, -V, V));
    return t;
  },

  stress(g) {
    return tree(g, g.int(1, 12), -3, 3, g.pick(['random', 'random', 'left', 'right', 'complete'] as const));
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
