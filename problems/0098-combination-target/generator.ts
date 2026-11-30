import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { candidates: number[]; target: number };

/** Number of combinations (multisets) of candidates with the given sum. */
function count(candidates: number[], target: number): number {
  const ways = new Array<number>(target + 1).fill(0);
  ways[0] = 1;
  for (const c of candidates) for (let t = c; t <= target; t++) ways[t]! += ways[t - c]!;
  return ways[target]!;
}

function make(g: Gen, n: number, target: number, lo = 2): Input {
  for (;;) {
    const candidates = g.distinctInts(Math.min(n, 40 - lo + 1), lo, 40);
    if (count(candidates, target) < 150) return { candidates, target };
    n = Math.max(1, n - 1);
  }
}

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [
      { candidates: [2], target: 1 },
      { candidates: [2], target: 40 },
      { candidates: [40], target: 40 },
      { candidates: [3, 5], target: 1 },
      { candidates: [7, 3, 2], target: 18 },
      { candidates: [2, 3, 4, 5], target: 16 },
    ];
    for (let r = 0; r < 10; r++) t.push(make(g, g.int(1, 6), g.int(1, 20)));
    for (let r = 0; r < 6; r++) t.push(make(g, g.int(10, 30), g.int(25, 40), g.int(2, 8)));
    t.push(make(g, 30, 40, 5));
    return t;
  },

  stress(g) {
    return make(g, g.int(1, 5), g.int(1, 15));
  },

  scale(g, n) {
    return make(g, Math.max(1, Math.min(30, n)), 40, 6);
  },

  validate({ candidates, target }) {
    const c = new Constraints().length(candidates, 1, 30, 'candidates').intRange(target, 1, 40, 'target');
    for (const x of candidates) c.intRange(x, 2, 40, 'candidates[i]');
    c.check(new Set(candidates).size === candidates.length, 'candidates must be distinct');
    c.check(count(candidates, target) < 150, 'there must be fewer than 150 combinations');
    return c.result();
  },
});
