import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { head: number[]; k: number };

const MAX_N = 5000;

function make(g: Gen, n: number, k = g.int(1, n)): Input {
  return { head: g.ints(n, 0, 1000), k };
}

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [
      { head: [1], k: 1 },
      { head: [1, 2], k: 2 },
      { head: [1, 2, 3], k: 2 },
      { head: [1, 2, 3, 4], k: 4 },
      { head: [1, 2, 3, 4, 5, 6], k: 3 },
      { head: [1, 2, 3, 4, 5, 6, 7], k: 3 },
    ];
    for (let r = 0; r < 14; r++) t.push(make(g, g.int(1, 25)));
    for (let r = 0; r < 4; r++) t.push(make(g, g.int(100, 2000)));
    t.push(make(g, MAX_N, 1));
    t.push(make(g, MAX_N, MAX_N));
    t.push(make(g, MAX_N, 7));
    t.push(make(g, MAX_N - 1, 2));
    return t;
  },

  stress(g) {
    return make(g, g.int(1, 9));
  },

  scale(g, n) {
    const len = Math.max(1, Math.min(MAX_N, n));
    return make(g, len, Math.max(1, Math.floor(len / 7)));
  },

  validate({ head, k }) {
    const c = new Constraints().length(head, 1, MAX_N, 'head').intRange(k, 1, head.length, 'k');
    for (const v of head) c.intRange(v, 0, 1000, 'node.val');
    return c.result();
  },
});
