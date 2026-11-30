import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { preorder: number[]; inorder: number[] };

const MAX_N = 10_000;
const V = 10_000;

/** Children (by node index = i-th non-null entry) of a level-order tree. */
function children(tree: (number | null)[]): [number, number][] {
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

function orders(values: number[], kids: [number, number][]): Input {
  const preorder: number[] = [];
  const inorder: number[] = [];
  const pre = [0];
  while (pre.length) {
    const i = pre.pop()!;
    preorder.push(values[i]!);
    const [l, r] = kids[i]!;
    if (r >= 0) pre.push(r);
    if (l >= 0) pre.push(l);
  }
  const stack: number[] = [];
  let cur = 0;
  while (cur >= 0 || stack.length) {
    while (cur >= 0) {
      stack.push(cur);
      cur = kids[cur]![0];
    }
    const i = stack.pop()!;
    inorder.push(values[i]!);
    cur = kids[i]![1];
  }
  return { preorder, inorder };
}

function make(g: Gen, n: number, shape: 'random' | 'left' | 'right' | 'complete' = 'random'): Input {
  const values = g.distinctInts(n, -V, V);
  const tree = g.tree(n, (i) => values[i]!, shape);
  return orders(values, children(tree));
}

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [
      { preorder: [1], inorder: [1] },
      { preorder: [1, 2], inorder: [2, 1] },
      { preorder: [1, 2], inorder: [1, 2] },
      { preorder: [1, 2, 3], inorder: [2, 1, 3] },
      { preorder: [1, 2, 4, 5, 3, 6, 7], inorder: [4, 2, 5, 1, 6, 3, 7] },
    ];
    for (let r = 0; r < 12; r++) t.push(make(g, g.int(2, 30), g.pick(['random', 'random', 'left', 'right', 'complete'] as const)));
    for (let r = 0; r < 4; r++) t.push(make(g, g.int(500, 3000)));
    t.push(make(g, MAX_N, 'left'));
    t.push(make(g, MAX_N, 'right'));
    t.push(make(g, MAX_N, 'complete'));
    t.push(make(g, MAX_N));
    return t;
  },

  stress(g) {
    return make(g, g.int(1, 10), g.pick(['random', 'random', 'left', 'right', 'complete'] as const));
  },

  scale(g, n) {
    return make(g, Math.max(1, Math.min(MAX_N, n)));
  },

  validate({ preorder, inorder }) {
    const c = new Constraints().length(preorder, 1, MAX_N, 'preorder').check(preorder.length === inorder.length, 'both arrays must have the same length');
    for (const v of preorder) c.intRange(v, -V, V, 'value');
    c.check(new Set(preorder).size === preorder.length, 'values must be distinct');
    const pos = new Map(inorder.map((v, i) => [v, i] as const));
    c.check(pos.size === inorder.length && preorder.every((v) => pos.has(v)), 'both arrays must contain the same values');
    if (c.result() === null) {
      // rebuild and compare the in-order: consistent iff the ranges never run out
      let next = 0;
      let consistent = true;
      const work: [number, number][] = [[0, inorder.length]];
      while (work.length && consistent) {
        const [lo, hi] = work.pop()!;
        if (lo >= hi) continue;
        const m = pos.get(preorder[next++]!)!;
        if (m < lo || m >= hi) consistent = false;
        work.push([m + 1, hi], [lo, m]);
      }
      c.check(consistent && next === preorder.length, 'the arrays must be traversals of the same tree');
    }
    return c.result();
  },
});
