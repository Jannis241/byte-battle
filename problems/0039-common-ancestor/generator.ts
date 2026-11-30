import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Tree = (number | null)[];
type Input = { root: Tree; p: number; q: number };

const MAX_N = 10_000;
const V = 1_000_000_000;

function make(g: Gen, n: number, lo: number, hi: number, shape: 'random' | 'left' | 'right' | 'complete' = 'random'): Input {
  const values = g.distinctInts(n, lo, hi);
  const root = g.tree(n, (i) => values[i]!, shape);
  const [p, q] = g.shuffle(values).slice(0, 2) as [number, number];
  return { root, p, q };
}

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [
      { root: [1, 2], p: 1, q: 2 },
      { root: [1, null, 2], p: 2, q: 1 },
      { root: [1, 2, 3], p: 2, q: 3 },
      { root: [1, 2, 3, 4, 5], p: 4, q: 5 },
      { root: [1, 2, 3, 4, 5], p: 4, q: 3 },
      { root: [-V, V, 0], p: V, q: 0 },
      { root: [6, 2, 8, 0, 4, 7, 9, null, null, 3, 5], p: 3, q: 5 },
    ];
    for (let r = 0; r < 12; r++) t.push(make(g, g.int(2, 30), -50, 50));
    for (let r = 0; r < 4; r++) t.push(make(g, g.int(500, 3000), -V, V));
    const chain = make(g, MAX_N, -V, V, 'left');
    const deep = chain.root.filter((x): x is number => x !== null);
    t.push({ root: chain.root, p: deep[MAX_N - 1]!, q: deep[MAX_N - 2]! });
    t.push(make(g, MAX_N, -V, V, 'right'));
    t.push(make(g, MAX_N, -V, V, 'complete'));
    t.push(make(g, MAX_N, -V, V));
    return t;
  },

  stress(g) {
    return make(g, g.int(2, 10), -9, 9, g.pick(['random', 'random', 'left', 'right', 'complete'] as const));
  },

  scale(g, n) {
    return make(g, Math.max(2, Math.min(MAX_N, n)), -V, V);
  },

  validate({ root, p, q }) {
    const values = root.filter((x): x is number => x !== null);
    const c = new Constraints().check(values.length >= 2 && values.length <= MAX_N, `the tree must have 2 to ${MAX_N} nodes`);
    for (const v of values) c.intRange(v, -V, V, 'node.val');
    c.check(new Set(values).size === values.length, 'all values must be distinct');
    c.check(p !== q, 'p and q must be different');
    c.check(values.includes(p) && values.includes(q), 'p and q must occur in the tree');
    return c.result();
  },
});
