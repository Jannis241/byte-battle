import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Tree = (number | null)[];
type Input = { a: Tree; b: Tree };

const MAX_N = 10_000;
const V = 10_000;

function pair(g: Gen, n: number, shape: 'random' | 'left' | 'right' | 'complete' = 'random'): Input {
  const a = g.tree(n, () => g.int(-5, 5), shape);
  const b = [...a];
  const kind = g.int(0, 3);
  if (kind === 1 && b.length > 0) {
    const i = g.int(0, b.length - 1);
    if (b[i] !== null) b[i] = (b[i] as number) + 1;
  } else if (kind === 2) {
    return { a, b: g.tree(n, () => g.int(-5, 5), shape) };
  }
  return { a, b };
}

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [
      { a: [], b: [] },
      { a: [1], b: [] },
      { a: [], b: [1] },
      { a: [1], b: [2] },
      { a: [1, 2], b: [1, null, 2] },
      { a: [V, -V], b: [V, -V] },
    ];
    for (let r = 0; r < 12; r++) t.push(pair(g, g.int(1, 30)));
    for (let r = 0; r < 4; r++) t.push(pair(g, g.int(500, 3000)));
    const big = g.tree(MAX_N, () => g.int(-V, V));
    t.push({ a: big, b: [...big] });
    const chain = g.tree(MAX_N, () => g.int(-V, V), 'left');
    const changed = [...chain];
    changed[changed.length - 1] = 0;
    t.push({ a: chain, b: changed });
    return t;
  },

  stress(g) {
    return pair(g, g.int(0, 8));
  },

  scale(g, n) {
    const t = g.tree(Math.max(1, Math.min(MAX_N, n)), () => g.int(-V, V));
    return { a: t, b: [...t] };
  },

  validate({ a, b }) {
    const c = new Constraints();
    for (const tree of [a, b]) {
      const values = tree.filter((x): x is number => x !== null);
      c.check(values.length <= MAX_N, `a tree may have at most ${MAX_N} nodes`);
      for (const v of values) c.intRange(v, -V, V, 'node.val');
    }
    return c.result();
  },
});
