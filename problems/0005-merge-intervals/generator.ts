import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { intervals: number[][] };

const MAX_N = 10_000;
const V = 1_000_000;

function randomIntervals(g: Gen, n: number, maxCoord: number, maxLen: number): number[][] {
  return g.array(n, () => {
    const start = g.int(0, maxCoord);
    return [start, Math.min(maxCoord, start + g.int(0, maxLen))];
  });
}

/** n disjoint intervals with gaps between them, shuffled. */
function disjoint(g: Gen, n: number): number[][] {
  const out: number[][] = [];
  let x = g.int(0, 3);
  for (let i = 0; i < n; i++) {
    const end = x + g.int(0, 5);
    out.push([x, end]);
    x = end + 1 + g.int(0, 5);
  }
  return g.shuffle(out);
}

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [
      { intervals: [[0, 0]] },
      { intervals: [[1, 3], [1, 3]] },
      { intervals: [[1, 10], [2, 3], [4, 5]] },
      { intervals: [[1, 2], [2, 3], [3, 4], [4, 5]] },
      { intervals: [[1, 2], [3, 4], [5, 6]] },
      { intervals: [[5, 6], [3, 4], [1, 2]] },
      { intervals: [[7, 7], [7, 7], [6, 8]] },
      { intervals: [[0, V], [V, V], [0, 0]] },
      { intervals: [[3, 5], [0, 1], [2, 2], [6, 9], [8, 10], [1, 2]] },
    ];
    for (let r = 0; r < 10; r++) t.push({ intervals: randomIntervals(g, g.int(2, 30), 60, 8) });
    for (let r = 0; r < 4; r++) t.push({ intervals: randomIntervals(g, g.int(100, 2000), V, 2000) });
    t.push({ intervals: disjoint(g, 3000) });
    t.push({ intervals: randomIntervals(g, MAX_N, V, 50) });
    t.push({ intervals: randomIntervals(g, MAX_N, V, 400) });
    t.push({ intervals: randomIntervals(g, MAX_N, 1000, 3) });
    t.push({ intervals: disjoint(g, MAX_N) });
    return t;
  },

  stress(g) {
    return { intervals: randomIntervals(g, g.int(1, 7), 12, 4) };
  },

  scale(g, n) {
    return { intervals: randomIntervals(g, Math.max(1, n), V, 100) };
  },

  validate({ intervals }) {
    const c = new Constraints().length(intervals, 1, MAX_N, 'intervals');
    for (const iv of intervals) {
      c.check(iv.length === 2, 'every interval must have exactly two numbers');
      c.intRange(iv[0], 0, V, 'start').intRange(iv[1], 0, V, 'end').check(iv[0]! <= iv[1]!, 'start must not exceed end');
    }
    return c.result();
  },
});
