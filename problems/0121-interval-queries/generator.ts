import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { intervals: number[][]; queries: number[] };

const MAX_N = 100_000;
const V = 10_000_000;

function make(g: Gen, n: number, q: number, hi: number, maxLen: number): Input {
  const intervals = Array.from({ length: n }, () => {
    const l = g.int(1, hi);
    return [l, Math.min(hi, l + g.int(0, maxLen))];
  });
  return { intervals, queries: g.ints(q, 1, hi) };
}

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [
      { intervals: [[1, 1]], queries: [1] },
      { intervals: [[1, 1]], queries: [2] },
      { intervals: [[1, 10], [3, 3]], queries: [3, 3, 4] },
      { intervals: [[1, V]], queries: [1, V, V / 2] },
      { intervals: [[2, 5], [5, 9], [5, 5]], queries: [1, 5, 9, 10] },
    ];
    for (let r = 0; r < 12; r++) t.push(make(g, g.int(1, 8), g.int(1, 8), 20, 6));
    for (let r = 0; r < 4; r++) t.push(make(g, g.int(1000, 5000), g.int(1000, 5000), V, 100_000));
    t.push(make(g, MAX_N, MAX_N, 100_000, 5_000));
    t.push(make(g, 20_000, 20_000, 1000, 1000));
    // nested intervals: every query lies in all of them
    t.push({ intervals: Array.from({ length: 20_000 }, (_, i) => [1 + i, V - i]), queries: g.ints(20_000, V / 2 - 1000, V / 2 + 1000) });
    return t;
  },

  stress(g) {
    return make(g, g.int(1, 6), g.int(1, 6), 12, 5);
  },

  scale(g, n) {
    const size = Math.max(1, Math.min(MAX_N, n));
    return make(g, size, size, V, 500_000);
  },

  validate({ intervals, queries }) {
    const c = new Constraints().length(intervals, 1, MAX_N, 'intervals').length(queries, 1, MAX_N, 'queries');
    for (const iv of intervals) c.check(iv.length === 2 && Number.isInteger(iv[0]) && Number.isInteger(iv[1]) && iv[0]! >= 1 && iv[0]! <= iv[1]! && iv[1]! <= V, `intervals must be [left, right] with 1 <= left <= right <= ${V}`);
    for (const x of queries) c.intRange(x, 1, V, 'queries[j]');
    return c.result();
  },
});
