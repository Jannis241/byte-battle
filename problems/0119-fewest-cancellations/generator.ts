import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { meetings: number[][] };

const MAX_N = 100_000;
const V = 1_000_000_000;

function make(g: Gen, n: number, hi: number, maxLen: number): Input {
  return {
    meetings: Array.from({ length: n }, () => {
      const s = g.int(0, hi - 1);
      return [s, Math.min(hi, s + g.int(1, maxLen))];
    }),
  };
}

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [[[0, 1]], [[0, 5], [1, 2], [2, 3], [3, 4]], [[0, 10], [10, 20]], [[1, 3], [2, 4], [3, 5]], [[5, 6], [1, 9], [2, 3]]].map((meetings) => ({ meetings }));
    for (let r = 0; r < 12; r++) t.push(make(g, g.int(1, 10), 20, 6));
    for (let r = 0; r < 4; r++) t.push(make(g, g.int(1000, 5000), V, 1_000_000));
    t.push(make(g, MAX_N, 1_000_000, 50));
    t.push({ meetings: g.shuffle(Array.from({ length: 50_000 }, (_, i) => [i, i + 1])) });
    t.push(make(g, 20_000, 1000, 1000));
    return t;
  },

  stress(g) {
    return make(g, g.int(1, 8), 12, 5);
  },

  scale(g, n) {
    return make(g, Math.max(1, Math.min(MAX_N, n)), V, 50_000);
  },

  validate({ meetings }) {
    const c = new Constraints().length(meetings, 1, MAX_N, 'meetings');
    for (const m of meetings) c.check(m.length === 2 && Number.isInteger(m[0]) && Number.isInteger(m[1]) && m[0]! >= 0 && m[0]! < m[1]! && m[1]! <= V, `meetings must be [start, end] with 0 <= start < end <= ${V}`);
    return c.result();
  },
});
