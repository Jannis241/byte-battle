import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { intervals: number[][]; newInterval: number[] };

const MAX_N = 10_000;
const V = 1_000_000;

/** n sorted, non-overlapping intervals within [0, hi]. */
function disjoint(g: Gen, n: number, hi: number): number[][] {
  const points = g.distinctInts(Math.min(2 * n, hi + 1), 0, hi).sort((a, b) => a - b);
  const out: number[][] = [];
  // consecutive pairs of distinct sorted points: the next interval starts after this one ends
  for (let i = 0; i + 1 < points.length; i += 2) out.push([points[i]!, points[i + 1]!]);
  return out;
}

function make(g: Gen, n: number, hi: number): Input {
  const intervals = disjoint(g, n, hi);
  const a = g.int(0, hi);
  const b = g.bool(0.8) ? Math.min(hi, a + g.int(0, Math.max(1, Math.floor(hi / 8)))) : g.int(a, hi);
  return { intervals, newInterval: [a, b] };
}

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [
      { intervals: [], newInterval: [0, 0] },
      { intervals: [[1, 5]], newInterval: [6, 8] },
      { intervals: [[1, 5]], newInterval: [0, 0] },
      { intervals: [[1, 5]], newInterval: [5, 7] },
      { intervals: [[1, 5]], newInterval: [2, 3] },
      { intervals: [[1, 2], [4, 5]], newInterval: [3, 3] },
      { intervals: [[1, 2], [4, 5], [7, 8]], newInterval: [0, 10] },
    ];
    for (let r = 0; r < 12; r++) t.push(make(g, g.int(1, 8), 30));
    for (let r = 0; r < 4; r++) t.push(make(g, g.int(500, 5000), V));
    t.push(make(g, MAX_N, V));
    t.push({ intervals: disjoint(g, MAX_N, V), newInterval: [0, V] });
    t.push({ intervals: disjoint(g, MAX_N, V - 10), newInterval: [V, V] });
    return t;
  },

  stress(g) {
    return make(g, g.int(0, 5), 20);
  },

  scale(g, n) {
    return { intervals: disjoint(g, Math.max(1, Math.min(MAX_N, n)), V), newInterval: [V / 2, V / 2] };
  },

  validate({ intervals, newInterval }) {
    const c = new Constraints().length(intervals, 0, MAX_N, 'intervals');
    for (const iv of [...intervals, newInterval]) c.check(iv.length === 2 && iv[0]! >= 0 && iv[0]! <= iv[1]! && iv[1]! <= V && iv.every(Number.isInteger), `intervals must be [start, end] with 0 <= start <= end <= ${V}`);
    for (let i = 1; i < intervals.length; i++) c.check(intervals[i - 1]![1]! < intervals[i]![0]!, 'intervals must be sorted and must not overlap');
    return c.result();
  },
});
