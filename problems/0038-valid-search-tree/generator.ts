import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Tree = (number | null)[];
type Input = { root: Tree };

const MAX_N = 10_000;
const MIN = -(2 ** 31);
const MAX = 2 ** 31 - 1;

interface Node {
  v: number;
  l: number;
  r: number;
}

/** Level-order array -> nodes (index 0 is the root). */
function parse(tree: Tree): Node[] {
  if (tree.length === 0) return [];
  const nodes: Node[] = [{ v: tree[0]!, l: -1, r: -1 }];
  const queue = [0];
  let i = 1;
  for (let q = 0; q < queue.length && i < tree.length; q++) {
    const parent = nodes[queue[q]!]!;
    for (const side of ['l', 'r'] as const) {
      if (i >= tree.length) break;
      const v = tree[i++];
      if (v !== null && v !== undefined) {
        nodes.push({ v, l: -1, r: -1 });
        parent[side] = nodes.length - 1;
        queue.push(nodes.length - 1);
      }
    }
  }
  return nodes;
}

function serialize(nodes: Node[]): Tree {
  if (nodes.length === 0) return [];
  const out: Tree = [];
  const queue: number[] = [0];
  for (let q = 0; q < queue.length; q++) {
    const i = queue[q]!;
    if (i < 0) {
      out.push(null);
      continue;
    }
    out.push(nodes[i]!.v);
    queue.push(nodes[i]!.l, nodes[i]!.r);
  }
  while (out.length > 0 && out[out.length - 1] === null) out.pop();
  return out;
}

function inorder(nodes: Node[]): number[] {
  const order: number[] = [];
  const stack: number[] = [];
  let cur = nodes.length ? 0 : -1;
  while (cur >= 0 || stack.length) {
    while (cur >= 0) {
      stack.push(cur);
      cur = nodes[cur]!.l;
    }
    cur = stack.pop()!;
    order.push(cur);
    cur = nodes[cur]!.r;
  }
  return order;
}

/** A valid search tree with the given shape and sorted distinct values. */
function searchTree(g: Gen, n: number, lo: number, hi: number, shape: 'random' | 'left' | 'right' | 'complete' = 'random'): Node[] {
  const nodes = parse(g.tree(n, () => 0, shape));
  const values = g.distinctInts(n, lo, hi).sort((a, b) => a - b);
  inorder(nodes).forEach((idx, k) => (nodes[idx]!.v = values[k]!));
  return nodes;
}

/** Breaks the tree in one of several ways (the result may occasionally still be valid). */
function spoil(g: Gen, nodes: Node[]): Node[] {
  if (nodes.length < 2) return nodes;
  const kind = g.int(0, 2);
  if (kind === 0) {
    const a = g.int(0, nodes.length - 1);
    const b = g.int(0, nodes.length - 1);
    [nodes[a]!.v, nodes[b]!.v] = [nodes[b]!.v, nodes[a]!.v];
  } else if (kind === 1) {
    // a child gets the value of its parent
    const withChild = nodes.filter((x) => x.l >= 0 || x.r >= 0);
    const p = g.pick(withChild);
    const c = p.l >= 0 ? p.l : p.r;
    nodes[c]!.v = p.v;
  } else {
    // the deepest-left node of the right subtree drops below the root: only the ancestors notice
    let i = nodes[0]!.r;
    if (i < 0) return spoil(g, nodes);
    while (nodes[i]!.l >= 0) i = nodes[i]!.l;
    nodes[i]!.v = Math.max(MIN, nodes[0]!.v - 1);
  }
  return nodes;
}

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [
      { root: [] },
      { root: [0] },
      { root: [MIN] },
      { root: [MAX] },
      { root: [2, 1, 3] },
      { root: [2, 3, 1] },
      { root: [1, 1] },
      { root: [1, null, 1] },
      { root: [MAX, MIN] },
      { root: [MIN, null, MAX] },
      { root: [5, 1, 7, null, null, 4, 8] },
      { root: [10, 5, 15, null, null, 6, 20] },
      { root: [3, 1, 5, 0, 2, 4, 6] },
      { root: [3, 1, 5, 0, 4, 2, 6] },
    ];
    for (let r = 0; r < 8; r++) t.push({ root: serialize(searchTree(g, g.int(2, 30), -50, 50)) });
    for (let r = 0; r < 8; r++) t.push({ root: serialize(spoil(g, searchTree(g, g.int(2, 30), -50, 50))) });
    for (let r = 0; r < 3; r++) t.push({ root: serialize(searchTree(g, g.int(500, 3000), MIN, MAX)) });
    for (let r = 0; r < 3; r++) t.push({ root: serialize(spoil(g, searchTree(g, g.int(500, 3000), MIN, MAX))) });
    t.push({ root: serialize(searchTree(g, MAX_N, MIN, MAX, 'left')) });
    t.push({ root: serialize(searchTree(g, MAX_N, MIN, MAX, 'right')) });
    t.push({ root: serialize(searchTree(g, MAX_N, MIN, MAX, 'complete')) });
    t.push({ root: serialize(spoil(g, searchTree(g, MAX_N, MIN, MAX, 'complete'))) });
    return t;
  },

  stress(g) {
    const nodes = searchTree(g, g.int(0, 9), -9, 9, g.pick(['random', 'random', 'left', 'right', 'complete'] as const));
    return { root: serialize(g.bool() ? spoil(g, nodes) : nodes) };
  },

  scale(g, n) {
    return { root: serialize(searchTree(g, Math.max(1, Math.min(MAX_N, n)), MIN, MAX)) };
  },

  validate({ root }) {
    const values = root.filter((x): x is number => x !== null);
    const c = new Constraints().check(values.length <= MAX_N, `the tree may have at most ${MAX_N} nodes`);
    for (const v of values) c.intRange(v, MIN, MAX, 'node.val');
    return c.result();
  },
});
