import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { hops: number[] };

const MAX_N = 100_000;
const MAX_HOP = 100_000;

/** Random hop lengths, repaired so that the last index stays reachable. */
function make(g: Gen, n: number, maxHop: number): Input {
  const hops = g.array(n, () => g.int(0, maxHop));
  let reach = 0;
  for (let i = 0; i < n - 1; i++) {
    if (i === reach && i + hops[i]! <= reach) hops[i] = Math.max(1, hops[i]!); // never get stuck
    reach = Math.max(reach, i + hops[i]!);
  }
  return { hops };
}

function reachable(hops: number[]): boolean {
  let reach = 0;
  for (let i = 0; i < hops.length; i++) {
    if (i > reach) return false;
    reach = Math.max(reach, i + hops[i]!);
  }
  return true;
}

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [[0], [1, 0], [5, 0], [1, 1, 1], [2, 0, 0], [1, 2, 0, 0], [3, 0, 0, 1, 0], [2, 3, 0, 1, 4]].map((hops) => ({ hops }));
    for (let r = 0; r < 12; r++) t.push(make(g, g.int(1, 30), 4));
    for (let r = 0; r < 4; r++) t.push(make(g, g.int(1000, 20_000), 6));
    t.push({ hops: Array.from({ length: MAX_N }, () => MAX_HOP) });
    t.push({ hops: Array.from({ length: MAX_N }, () => 1) });
    t.push({ hops: Array.from({ length: MAX_N }, (_, i) => Math.min(MAX_HOP, Math.max(1, MAX_N - 1 - i))) });
    t.push(make(g, MAX_N, 3));
    t.push(make(g, MAX_N, 1000));
    return t;
  },

  stress(g) {
    return make(g, g.int(1, 10), 3);
  },

  scale(g, n) {
    return make(g, Math.max(1, Math.min(MAX_N, n)), 3);
  },

  validate({ hops }) {
    const c = new Constraints().length(hops, 1, MAX_N, 'hops');
    for (const h of hops) c.intRange(h, 0, MAX_HOP, 'hops[i]');
    c.check(reachable(hops), 'the last index must be reachable');
    return c.result();
  },
});
