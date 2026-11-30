import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Tree = (number | null)[];
type Input = { root: Tree; k: number };

const MAX_N = 10_000;
const V = 1_000_000_000;

/** Children of the level-order array's nodes (node i = i-th non-null entry). */
function children(tree: Tree): [number, number][] {
  const kids: [number, number][] = [];
  let count = tree.length ? 1 : 0;
  let i = 1;
  for (let q = 0; q < count; q++) {
    const pair: [number, number] = [-1, -1];
    for (const side of [0, 1]) {
      if (i >= tree.length) break;
      if (tree[i++] !== null) pair[side] = count++;
    }
    kids.push(pair);
  }
  return kids;
}

/** A random tree shape whose values are assigned so that it is a binary search tree. */
function bst(g: Gen, n: number, shape: 'random' | 'left' | 'right' | 'complete' = 'random', lo = 0, hi = V): Tree {
  const tree = g.tree(n, () => 0, shape);
  const kids = children(tree);
  const values = g.distinctInts(n, lo, hi).sort((a, b) => a - b);
  const assigned = new Array<number>(n);
  const stack: number[] = [];
  let cur = n ? 0 : -1;
  let rank = 0;
  while (cur >= 0 || stack.length) {
    while (cur >= 0) {
      stack.push(cur);
      cur = kids[cur]?.[0] ?? -1;
    }
    const node = stack.pop()!;
    assigned[node] = values[rank++]!;
    cur = kids[node]?.[1] ?? -1;
  }
  let next = 0;
  return tree.map((x) => (x === null ? null : assigned[next++]!));
}

function make(g: Gen, n: number, shape: 'random' | 'left' | 'right' | 'complete' = 'random', k = g.int(1, n)): Input {
  return { root: bst(g, n, shape), k };
}

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [
      { root: [1], k: 1 },
      { root: [2, 1], k: 1 },
      { root: [2, 1], k: 2 },
      { root: [1, null, 2], k: 2 },
      { root: [4, 2, 6, 1, 3, 5, 7], k: 4 },
      { root: [0, null, V], k: 2 },
    ];
    for (let r = 0; r < 12; r++) t.push(make(g, g.int(2, 30), g.pick(['random', 'random', 'left', 'right', 'complete'] as const)));
    for (let r = 0; r < 4; r++) t.push(make(g, g.int(500, 3000)));
    t.push(make(g, MAX_N, 'left', MAX_N));
    t.push(make(g, MAX_N, 'right', MAX_N));
    t.push(make(g, MAX_N, 'right', 1));
    t.push(make(g, MAX_N, 'complete'));
    t.push(make(g, MAX_N));
    return t;
  },

  stress(g) {
    return make(g, g.int(1, 12), g.pick(['random', 'random', 'left', 'right', 'complete'] as const));
  },

  scale(g, n) {
    const len = Math.max(1, Math.min(MAX_N, n));
    return make(g, len, 'random', len);
  },

  validate({ root, k }) {
    const values = root.filter((x): x is number => x !== null);
    const c = new Constraints().check(values.length >= 1 && values.length <= MAX_N, `the tree must have 1 to ${MAX_N} nodes`);
    for (const v of values) c.intRange(v, 0, V, 'node.val');
    c.intRange(k, 1, values.length, 'k');
    // in-order must be strictly increasing
    const kids = children(root);
    const order: number[] = [];
    const stack: number[] = [];
    let cur = values.length ? 0 : -1;
    while (cur >= 0 || stack.length) {
      while (cur >= 0) {
        stack.push(cur);
        cur = kids[cur]?.[0] ?? -1;
      }
      const node = stack.pop()!;
      order.push(values[node]!);
      cur = kids[node]?.[1] ?? -1;
    }
    c.check(order.every((v, i) => i === 0 || order[i - 1]! < v), 'the tree must be a binary search tree with distinct values');
    return c.result();
  },
});
