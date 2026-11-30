import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Tree = (number | null)[];
type Input = { root: Tree; sub: Tree };

const MAX_ROOT = 2000;
const MAX_SUB = 1000;
const V = 10_000;
type Shape = 'random' | 'left' | 'right' | 'complete';

/** Children (by node index = i-th non-null entry) of a level-order tree. */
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

/** Level-order encoding of the subtree rooted at node `start`. */
function extract(tree: Tree, start: number): Tree {
  const values = tree.filter((x): x is number => x !== null);
  const kids = children(tree);
  const out: Tree = [];
  const queue = [start];
  for (let q = 0; q < queue.length; q++) {
    const i = queue[q]!;
    if (i < 0) {
      out.push(null);
      continue;
    }
    out.push(values[i]!);
    queue.push(kids[i]![0], kids[i]![1]);
  }
  while (out.length && out[out.length - 1] === null) out.pop();
  return out;
}

const size = (t: Tree) => t.filter((x) => x !== null).length;

/** A copy of one of root's subtrees (small enough), possibly slightly changed. */
function make(g: Gen, n: number, lo: number, hi: number, shape: Shape = 'random', change = g.bool()): Input {
  const root = g.tree(n, () => g.int(lo, hi), shape);
  let sub: Tree = [];
  for (let tries = 0; tries < 50; tries++) {
    sub = extract(root, g.int(0, n - 1));
    if (size(sub) <= MAX_SUB) break;
  }
  if (size(sub) > MAX_SUB) sub = extract(root, n - 1);
  if (change) {
    if (g.bool() && size(sub) < MAX_SUB) sub = [...sub, g.int(lo, hi)];
    else {
      const positions = sub.flatMap((x, i) => (x === null ? [] : [i]));
      const at = g.pick(positions);
      sub = sub.map((x, i) => (i === at ? ((x as number) === hi ? lo : (x as number) + 1) : x));
    }
  }
  return { root, sub };
}

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [
      { root: [1], sub: [1] },
      { root: [1], sub: [2] },
      { root: [1, 2], sub: [2] },
      { root: [1, 2], sub: [1] },
      { root: [1, null, 1, null, 1], sub: [1, null, 1] },
      { root: [12], sub: [2] },
      { root: [1, 2, 3], sub: [1, 2] },
    ];
    for (let r = 0; r < 10; r++) t.push(make(g, g.int(2, 30), 0, 2));
    for (let r = 0; r < 4; r++) t.push(make(g, g.int(200, MAX_ROOT), -V, V));
    const zeros = (n: number, shape: Shape) => g.tree(n, () => 0, shape);
    t.push({ root: zeros(MAX_ROOT, 'left'), sub: [...zeros(MAX_SUB - 1, 'left'), 1] });
    t.push({ root: zeros(MAX_ROOT, 'left'), sub: zeros(MAX_SUB, 'left') });
    t.push({ root: zeros(MAX_ROOT, 'complete'), sub: zeros(MAX_SUB, 'complete') });
    t.push(make(g, MAX_ROOT, 0, 1, 'complete', true));
    t.push(make(g, MAX_ROOT, 0, 1, 'random', false));
    return t;
  },

  stress(g) {
    return make(g, g.int(1, 10), 0, 2, g.pick(['random', 'random', 'left', 'right', 'complete'] as const));
  },

  scale(g, n) {
    const len = Math.max(2, Math.min(MAX_ROOT, n));
    return { root: g.tree(len, () => 0, 'complete'), sub: g.tree(Math.max(1, Math.floor(len / 2)), () => 0, 'complete') };
  },

  validate({ root, sub }) {
    const c = new Constraints();
    for (const [tree, name, max] of [[root, 'root', MAX_ROOT], [sub, 'sub', MAX_SUB]] as const) {
      const values = tree.filter((x): x is number => x !== null);
      c.check(values.length >= 1 && values.length <= max, `${name} must have 1 to ${max} nodes`);
      for (const v of values) c.intRange(v, -V, V, 'node.val');
    }
    return c.result();
  },
});
