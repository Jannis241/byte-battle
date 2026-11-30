import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { meetings: number[][] };

const MAX_N = 100_000;
const T = 1_000_000_000;

function meetings(g: Gen, n: number, horizon: number, maxLen: number): number[][] {
  return g.array(n, () => {
    const start = g.int(0, horizon - 1);
    return [start, Math.min(horizon, start + g.int(1, maxLen))];
  });
}

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [
      { meetings: [[0, 1]] },
      { meetings: [[0, T]] },
      { meetings: [[1, 2], [2, 3]] },
      { meetings: [[1, 3], [2, 3]] },
      { meetings: [[5, 10], [0, 5]] },
      { meetings: [[1, 10], [2, 3], [4, 5], [6, 7]] },
      { meetings: [[1, 2], [1, 2], [1, 2]] },
      { meetings: [[0, 30], [5, 10], [15, 20]] },
      { meetings: [[7, 10], [2, 4]] },
    ];
    for (let r = 0; r < 12; r++) t.push({ meetings: meetings(g, g.int(1, 30), 40, 10) });
    for (let r = 0; r < 4; r++) t.push({ meetings: meetings(g, g.int(1000, 20_000), 100_000, 2000) });
    t.push({ meetings: Array.from({ length: MAX_N }, () => [0, 9]) });
    t.push({ meetings: Array.from({ length: 50_000 }, (_, i) => [i, i + 1]) });
    t.push({ meetings: Array.from({ length: 50_000 }, (_, i) => [i, 50_000 + i]) });
    t.push({ meetings: meetings(g, 30_000, T, 50_000_000) });
    t.push({ meetings: meetings(g, 50_000, 1000, 20) });
    return t;
  },

  stress(g) {
    return { meetings: meetings(g, g.int(1, 8), 12, 5) };
  },

  scale(g, n) {
    return { meetings: meetings(g, Math.max(1, n), T, 1_000_000) };
  },

  validate({ meetings: list }) {
    const c = new Constraints().length(list, 1, MAX_N, 'meetings');
    for (const m of list) {
      c.check(m.length === 2, 'every meeting must be [start, end]');
      c.intRange(m[0], 0, T, 'start').intRange(m[1], 0, T, 'end');
      c.check(m[0]! < m[1]!, 'start must be smaller than end');
    }
    return c.result();
  },
});
