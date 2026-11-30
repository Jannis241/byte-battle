import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { n: number; edges: number[][] };

const MAX_N = 10_000;
const MAX_E = 20_000;

function tree(g: Gen, n: number): number[][] {
  const labels = g.shuffle(Array.from({ length: n }, (_, i) => i));
  const edges: number[][] = [];
  for (let i = 1; i < n; i++) {
    const p = labels[g.int(0, i - 1)]!;
    edges.push(g.bool() ? [p, labels[i]!] : [labels[i]!, p]);
  }
  return edges;
}

function addEdge(g: Gen, n: number, edges: number[][]): void {
  const present = new Set(edges.map(([a, b]) => `${Math.min(a!, b!)},${Math.max(a!, b!)}`));
  for (let tries = 0; tries < 100; tries++) {
    const a = g.int(0, n - 1);
    const b = g.int(0, n - 1);
    if (a !== b && !present.has(`${Math.min(a, b)},${Math.max(a, b)}`)) {
      edges.push([a, b]);
      return;
    }
  }
}

/** kind 0: a tree, 1: tree + extra edge, 2: tree minus an edge, 3: n − 1 edges with a cycle and an isolated part */
function make(g: Gen, n: number, kind = g.int(0, 3)): Input {
  let edges = tree(g, n);
  if (kind === 1) addEdge(g, n, edges);
  else if (kind === 2 && edges.length) edges.splice(g.int(0, edges.length - 1), 1);
  else if (kind === 3 && n >= 4) {
    edges.splice(g.int(0, edges.length - 1), 1);
    addEdge(g, n, edges);
  }
  edges = g.shuffle(edges);
  return { n, edges };
}

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [
      { n: 1, edges: [] },
      { n: 2, edges: [] },
      { n: 2, edges: [[1, 0]] },
      { n: 3, edges: [[0, 1], [1, 2], [2, 0]] },
      { n: 4, edges: [[0, 1], [2, 3]] },
      { n: 4, edges: [[0, 1], [0, 2], [0, 3]] },
    ];
    for (let r = 0; r < 12; r++) t.push(make(g, g.int(2, 12)));
    for (let r = 0; r < 4; r++) t.push(make(g, g.int(500, 5000)));
    for (const kind of [0, 1, 2, 3]) t.push(make(g, MAX_N, kind));
    const dense: number[][] = [];
    for (let a = 0; a < 200 && dense.length < MAX_E; a++) for (let b = a + 1; b < 200 && dense.length < MAX_E; b++) dense.push([a, b]);
    t.push({ n: 200, edges: dense });
    return t;
  },

  stress(g) {
    return make(g, g.int(1, 7));
  },

  scale(g, n) {
    return make(g, Math.max(1, Math.min(MAX_N, n)), 0);
  },

  validate({ n, edges }) {
    const c = new Constraints().intRange(n, 1, MAX_N, 'n').length(edges, 0, MAX_E, 'edges');
    for (const e of edges) c.check(e.length === 2 && e[0] !== e[1] && e.every((x) => Number.isInteger(x) && x >= 0 && x < n), 'edges must join two different nodes in range');
    c.check(new Set(edges.map(([a, b]) => `${Math.min(a!, b!)},${Math.max(a!, b!)}`)).size === edges.length, 'no edge may appear twice');
    return c.result();
  },
});
