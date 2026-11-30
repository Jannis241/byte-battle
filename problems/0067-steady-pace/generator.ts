import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { piles: number[]; hours: number };

const MAX_N = 10_000;
const V = 1_000_000_000;

function make(g: Gen, n: number, maxPile: number): Input {
  const piles = g.ints(n, 1, maxPile);
  const total = piles.reduce((a, b) => a + b, 0);
  const hours = Math.min(V, g.int(n, Math.max(n, Math.min(V, total))));
  return { piles, hours };
}

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [
      { piles: [1], hours: 1 },
      { piles: [V], hours: 1 },
      { piles: [V], hours: V },
      { piles: [V, V], hours: 2 },
      { piles: [312884470], hours: 312884469 },
      { piles: [3, 6, 7, 11], hours: 4 },
      { piles: [3, 6, 7, 11], hours: 31 },
    ];
    for (let r = 0; r < 12; r++) t.push(make(g, g.int(1, 10), 30));
    for (let r = 0; r < 4; r++) t.push(make(g, g.int(100, 3000), 100_000));
    t.push(make(g, MAX_N, V));
    t.push({ piles: Array.from({ length: MAX_N }, () => V), hours: V });
    t.push({ piles: Array.from({ length: MAX_N }, (_, i) => i + 1), hours: MAX_N });
    t.push({ piles: Array.from({ length: MAX_N }, () => 999_999_937), hours: MAX_N * 7 });
    return t;
  },

  stress(g) {
    return make(g, g.int(1, 6), 12);
  },

  scale(g, n) {
    return make(g, Math.max(1, Math.min(MAX_N, n)), V);
  },

  validate({ piles, hours }) {
    const c = new Constraints().length(piles, 1, MAX_N, 'piles').intRange(hours, piles.length, V, 'hours');
    for (const p of piles) c.intRange(p, 1, V, 'piles[i]');
    return c.result();
  },
});
