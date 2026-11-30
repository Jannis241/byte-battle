import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { edges: number[][] };

const MAX_N = 10_000;

/** A random tree on 1..n plus one extra edge. With `cycleFirst`, the cycle's edges come first. */
function make(g: Gen, n: number, cycleFirst = false): Input {
  const labels = g.shuffle(Array.from({ length: n }, (_, i) => i + 1));
  const parent = new Map<number, number>();
  const edges: number[][] = [];
  for (let i = 1; i < n; i++) {
    const p = labels[g.int(Math.max(0, i - 30), i - 1)]!; // fairly deep trees
    parent.set(labels[i]!, p);
    edges.push([Math.min(p, labels[i]!), Math.max(p, labels[i]!)]);
  }
  const key = (a: number, b: number) => `${Math.min(a, b)},${Math.max(a, b)}`;
  const present = new Set(edges.map(([a, b]) => key(a!, b!)));
  let a = 0;
  let b = 0;
  do {
    a = g.int(1, n);
    b = g.int(1, n);
  } while (a === b || present.has(key(a, b)));
  edges.push([Math.min(a, b), Math.max(a, b)]);
  let order = g.shuffle(edges);
  if (cycleFirst) {
    // the cycle = the tree path between a and b plus the new edge
    const up = (x: number) => {
      const path = [x];
      while (parent.has(path[path.length - 1]!)) path.push(parent.get(path[path.length - 1]!)!);
      return path;
    };
    const pa = up(a);
    const pb = new Set(up(b));
    const meet = pa.find((x) => pb.has(x))!;
    const onCycle = new Set<string>([key(a, b)]);
    for (const start of [a, b]) for (let x = start; x !== meet; x = parent.get(x)!) onCycle.add(key(x, parent.get(x)!));
    order = [...order.filter(([x, y]) => onCycle.has(key(x!, y!))), ...order.filter(([x, y]) => !onCycle.has(key(x!, y!)))];
  }
  return { edges: order };
}

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [
      { edges: [[1, 2], [2, 3], [1, 3]] },
      { edges: [[1, 3], [2, 3], [1, 2]] },
      { edges: [[1, 2], [1, 3], [1, 4], [3, 4]] },
      { edges: [[3, 4], [1, 2], [2, 4], [3, 5], [2, 5]] },
    ];
    for (let r = 0; r < 12; r++) t.push(make(g, g.int(3, 15)));
    for (let r = 0; r < 4; r++) t.push(make(g, g.int(500, 5000)));
    t.push(make(g, MAX_N));
    t.push(make(g, MAX_N, true));
    return t;
  },

  stress(g) {
    return make(g, g.int(3, 8));
  },

  scale(g, n) {
    return make(g, Math.max(3, Math.min(MAX_N, n)), true);
  },

  validate({ edges }) {
    const n = edges.length;
    const c = new Constraints().length(edges, 3, MAX_N, 'edges');
    for (const e of edges) c.check(e.length === 2 && e[0]! >= 1 && e[0]! < e[1]! && e[1]! <= n, 'edges must be [a, b] with 1 <= a < b <= n');
    c.check(new Set(edges.map((e) => e.join(','))).size === n, 'no link may appear twice');
    // connected: union-find over all edges
    const parent = Array.from({ length: n + 1 }, (_, i) => i);
    const find = (x: number): number => (parent[x] === x ? x : (parent[x] = find(parent[x]!)));
    for (const [a, b] of edges) parent[find(a!)] = find(b!);
    const root = find(1);
    c.check(Array.from({ length: n }, (_, i) => find(i + 1)).every((r) => r === root), 'the network must be connected');
    return c.result();
  },
});
