import { Constraints, defineGenerator } from '../../src/core/gen';

type Input = { loot: number[] };

const MAX_N = 100_000;
const V = 10_000;

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [
      { loot: [0] },
      { loot: [7] },
      { loot: [1, 2] },
      { loot: [2, 1] },
      { loot: [2, 1, 1, 2] },
      { loot: [1, 2, 3, 1] },
      { loot: [2, 7, 9, 3, 1] },
      { loot: [V, 0, 0, V] },
      { loot: [4, 1, 1, 4, 1, 1, 4] },
    ];
    for (let r = 0; r < 12; r++) t.push({ loot: g.ints(g.int(1, 30), 0, 20) });
    for (let r = 0; r < 4; r++) t.push({ loot: g.ints(g.int(1000, 20_000), 0, V) });
    t.push({ loot: Array.from({ length: MAX_N }, () => V) });
    t.push({ loot: Array.from({ length: MAX_N }, (_, i) => (i % 3 === 0 ? V : 1)) });
    t.push({ loot: g.ints(MAX_N, 0, V) });
    return t;
  },

  stress(g) {
    return { loot: g.ints(g.int(1, 12), 0, 9) };
  },

  scale(g, n) {
    return { loot: g.ints(Math.max(1, n), 0, V) };
  },

  validate({ loot }) {
    const c = new Constraints().length(loot, 1, MAX_N, 'loot');
    for (const x of loot) c.intRange(x, 0, V, 'loot[i]');
    return c.result();
  },
});
