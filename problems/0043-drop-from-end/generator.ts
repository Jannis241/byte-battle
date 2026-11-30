import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { head: number[]; k: number };

const MAX_N = 100_000;
const V = 1_000_000_000;

function make(g: Gen, n: number, lo: number, hi: number, k = g.int(1, n)): Input {
  return { head: g.ints(n, lo, hi), k };
}

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [
      { head: [1], k: 1 },
      { head: [1, 2], k: 1 },
      { head: [1, 2], k: 2 },
      { head: [1, 2, 3], k: 2 },
      { head: [V, -V, V], k: 3 },
      { head: [4, 4, 4, 4], k: 1 },
    ];
    for (let r = 0; r < 14; r++) t.push(make(g, g.int(1, 25), -50, 50));
    for (let r = 0; r < 4; r++) t.push(make(g, g.int(1000, 10_000), -V, V));
    t.push(make(g, MAX_N, -9, 9, 1));
    t.push(make(g, MAX_N, -9, 9, MAX_N));
    t.push(make(g, 30_000, -V, V, 15_000));
    return t;
  },

  stress(g) {
    return make(g, g.int(1, 8), -9, 9);
  },

  scale(g, n) {
    const len = Math.max(1, Math.min(MAX_N, n));
    return make(g, len, -V, V, Math.ceil(len / 2));
  },

  validate({ head, k }) {
    const c = new Constraints().length(head, 1, MAX_N, 'head').intRange(k, 1, head.length, 'k');
    for (const v of head) c.intRange(v, -V, V, 'node.val');
    return c.result();
  },
});
