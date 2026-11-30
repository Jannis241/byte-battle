import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { root: (number | null)[] };

const MAX_N = 10_000;

const tree = (g: Gen, n: number, shape: 'random' | 'left' | 'right' | 'complete' = 'random'): Input => ({ root: g.tree(n, () => g.int(-100, 100), shape) });

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [{ root: [] }, { root: [1] }, { root: [1, 2] }, { root: [1, null, 3] }, { root: [1, 2, 3, 4, null, null, null, 5] }, { root: [1, 2, 3, null, 5, null, 4] }];
    for (let r = 0; r < 12; r++) t.push(tree(g, g.int(2, 40)));
    for (let r = 0; r < 4; r++) t.push(tree(g, g.int(500, 3000)));
    t.push(tree(g, MAX_N, 'left'));
    t.push(tree(g, MAX_N, 'right'));
    t.push(tree(g, MAX_N, 'complete'));
    t.push(tree(g, MAX_N));
    return t;
  },

  stress(g) {
    return tree(g, g.int(0, 12), g.pick(['random', 'random', 'left', 'right', 'complete'] as const));
  },

  scale(g, n) {
    return tree(g, Math.max(1, Math.min(MAX_N, n)));
  },

  validate({ root }) {
    const values = root.filter((x): x is number => x !== null);
    const c = new Constraints().check(values.length <= MAX_N, `the tree may have at most ${MAX_N} nodes`);
    for (const v of values) c.intRange(v, -100, 100, 'node.val');
    return c.result();
  },
});
