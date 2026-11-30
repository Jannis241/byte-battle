import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Tree = (number | null)[];
type Input = { root: Tree };

const MAX_N = 10_000;

interface N {
  l: N | null;
  r: N | null;
}

/** An AVL-like tree of the given height: balanced, but as sparse as possible. */
function sparse(height: number): N | null {
  if (height <= 0) return null;
  if (height === 1) return { l: null, r: null };
  return { l: sparse(height - 1), r: sparse(height - 2) };
}

function serialize(root: N | null, g: Gen): Tree {
  const out: Tree = [];
  const queue: (N | null)[] = [root];
  for (let i = 0; i < queue.length; i++) {
    const n = queue[i]!;
    if (!n) {
      out.push(null);
      continue;
    }
    out.push(g.int(-100, 100));
    queue.push(n.l, n.r);
  }
  while (out.length && out[out.length - 1] === null) out.pop();
  return out;
}

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [
      { root: [] },
      { root: [1] },
      { root: [1, 2] },
      { root: [1, 2, null, 3] },
      { root: [1, 2, 3, 4, null, null, 5] },
      { root: [1, 2, 2, 3, null, null, 3, 4, null, null, 4] },
    ];
    for (let h = 2; h <= 12; h++) t.push({ root: serialize(sparse(h), g) });
    for (let r = 0; r < 8; r++) t.push({ root: g.tree(g.int(2, 30), () => g.int(-9, 9)) });
    t.push({ root: g.tree(MAX_N, () => g.int(-9, 9), 'complete') });
    t.push({ root: g.tree(MAX_N, () => g.int(-9, 9), 'left') });
    t.push({ root: g.tree(MAX_N, () => g.int(-9, 9)) });
    // balanced near the root, but one deep leaf gets a chain of two nodes below it
    t.push({ root: serialize({ l: sparse(16), r: sparse(15) }, g) });
    const deep = { l: sparse(16), r: sparse(15) };
    let leaf: N = deep.l!;
    while (leaf.l) leaf = leaf.l;
    leaf.l = { l: { l: null, r: null }, r: null };
    t.push({ root: serialize(deep, g) });
    return t.filter((x) => x.root.filter((v) => v !== null).length <= MAX_N);
  },

  stress(g) {
    return { root: g.tree(g.int(0, 10), () => g.int(-5, 5), g.pick(['random', 'complete', 'left'] as const)) };
  },

  scale(g, n) {
    return { root: g.tree(Math.max(1, Math.min(MAX_N, n)), () => g.int(-9, 9), 'complete') };
  },

  validate({ root }) {
    const values = root.filter((x): x is number => x !== null);
    const c = new Constraints().check(values.length <= MAX_N, `the tree may have at most ${MAX_N} nodes`);
    for (const v of values) c.intRange(v, -10_000, 10_000, 'node.val');
    return c.result();
  },
});
