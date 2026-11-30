import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { triplets: number[][]; target: number[] };

const MAX_N = 100_000;
const MAX_V = 1000;

function triple(g: Gen, hi: number): number[] {
  return [g.int(1, hi), g.int(1, hi), g.int(1, hi)];
}

/** Random triplets; the target is either random or the merge of a few harmless-by-construction triplets. */
function make(g: Gen, n: number, hi: number, reachable: boolean): Input {
  const triplets = Array.from({ length: n }, () => triple(g, hi));
  let target: number[];
  if (reachable) {
    const picked = Array.from({ length: g.int(1, Math.min(3, n)) }, () => triplets[g.int(0, n - 1)]!);
    target = [0, 1, 2].map((j) => Math.max(...picked.map((t) => t[j]!)));
  } else {
    target = triple(g, hi);
  }
  return { triplets, target };
}

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [
      { triplets: [[1, 1, 1]], target: [1, 1, 1] },
      { triplets: [[1, 1, 1]], target: [1, 1, 2] },
      { triplets: [[3, 1, 1], [1, 3, 1], [1, 1, 3]], target: [3, 3, 3] },
      { triplets: [[3, 1, 1], [1, 3, 1], [1, 1, 4]], target: [3, 3, 3] },
      { triplets: [[1, 2, 3], [7, 1, 1]], target: [7, 2, 3] },
      { triplets: [[5, 5, 1], [1, 1, 5]], target: [5, 4, 5] },
    ];
    for (let r = 0; r < 12; r++) t.push(make(g, g.int(1, 10), 6, g.bool()));
    for (let r = 0; r < 4; r++) t.push(make(g, g.int(1000, 20_000), MAX_V, g.bool()));
    t.push(make(g, MAX_N, 99, true));
    t.push(make(g, 20_000, MAX_V, false));
    // only the very last triplet completes the target
    t.push({ triplets: [...Array.from({ length: MAX_N - 1 }, () => [g.int(1, 50), g.int(1, 50), g.int(1, 49)]), [1, 1, 50]], target: [50, 50, 50] });
    return t;
  },

  stress(g) {
    return make(g, g.int(1, 8), 4, g.bool());
  },

  scale(g, n) {
    return make(g, Math.max(1, Math.min(MAX_N, n)), MAX_V, true);
  },

  validate({ triplets, target }) {
    const c = new Constraints().length(triplets, 1, MAX_N, 'triplets');
    c.check(target.length === 3, 'target must have 3 values');
    for (const v of target) c.intRange(v, 1, MAX_V, 'target[j]');
    for (const t of triplets) {
      c.check(t.length === 3, 'every triplet must have 3 values');
      for (const v of t) c.intRange(v, 1, MAX_V, 'triplets[i][j]');
    }
    return c.result();
  },
});
