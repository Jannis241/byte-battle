import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { lists: number[][] };

const MAX_K = 10_000;
const MAX_NODES = 100_000;
const V = 10_000;

function sortedList(g: Gen, len: number, lo = -V, hi = V): number[] {
  return g.ints(len, lo, hi).sort((a, b) => a - b);
}

function lists(g: Gen, k: number, total: number, lo = -V, hi = V): Input {
  // split total into k random lengths (some lists may be empty)
  const cuts = g.ints(Math.max(0, k - 1), 0, total).sort((a, b) => a - b);
  const bounds = [0, ...cuts, total];
  return { lists: Array.from({ length: k }, (_, i) => sortedList(g, bounds[i + 1]! - bounds[i]!, lo, hi)) };
}

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [
      { lists: [] },
      { lists: [[]] },
      { lists: [[], []] },
      { lists: [[1]] },
      { lists: [[2], [1]] },
      { lists: [[1, 1, 1], [1, 1]] },
      { lists: [[-V, V], [0]] },
      { lists: [[1, 3, 5, 7], [2, 4, 6, 8]] },
      { lists: [[5, 6, 7], [1, 2, 3]] },
    ];
    for (let r = 0; r < 12; r++) t.push(lists(g, g.int(0, 8), g.int(0, 25), -20, 20));
    for (let r = 0; r < 4; r++) t.push(lists(g, g.int(10, 500), g.int(1000, 20_000)));
    t.push(lists(g, MAX_K, MAX_NODES));
    t.push(lists(g, 2, MAX_NODES));
    t.push({ lists: Array.from({ length: MAX_K }, (_, i) => Array.from({ length: 10 }, () => (i % 2 ? 7 : -7))) });
    t.push({ lists: Array.from({ length: MAX_K }, (_, i) => [Math.floor((i * 2) / 1000) - V]) });
    return t;
  },

  stress(g) {
    return lists(g, g.int(0, 5), g.int(0, 10), -5, 5);
  },

  scale(g, n) {
    const total = Math.max(1, Math.min(MAX_NODES, n));
    return lists(g, Math.max(1, Math.min(MAX_K, Math.floor(Math.sqrt(total) * 4))), total);
  },

  validate({ lists: all }) {
    const c = new Constraints().length(all, 0, MAX_K, 'lists');
    let total = 0;
    for (const l of all) {
      total += l.length;
      for (let i = 0; i < l.length; i++) {
        c.intRange(l[i], -V, V, 'node.val');
        if (i > 0) c.check(l[i - 1]! <= l[i]!, 'every list must be sorted');
      }
    }
    c.check(total <= MAX_NODES, `at most ${MAX_NODES} nodes in total`);
    return c.result();
  },
});
