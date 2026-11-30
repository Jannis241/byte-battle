import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { meetings: number[][] };

const MAX_N = 100_000;
const V = 1_000_000_000;

/** Back-to-back or separated meetings in random order; with `clash`, one pair overlaps. */
function make(g: Gen, n: number, clash: boolean, step = 10): Input {
  const meetings: number[][] = [];
  let t = g.int(0, step);
  for (let i = 0; i < n; i++) {
    const end = t + g.int(1, step);
    meetings.push([t, end]);
    t = end + g.int(0, step);
  }
  if (clash && n >= 2) {
    const i = g.int(0, n - 2);
    meetings[i + 1]![0] = meetings[i]![1]! - 1; // starts one unit before the previous one ends
    if (meetings[i + 1]![0]! <= meetings[i]![0]!) meetings[i + 1]![0] = meetings[i]![0]!;
  }
  return { meetings: g.shuffle(meetings) };
}

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [[], [[0, 1]], [[0, 1], [1, 2]], [[0, 2], [1, 3]], [[5, 10], [0, 5]], [[0, 10], [2, 3]], [[3, 4], [3, 4]]].map((meetings) => ({ meetings }));
    for (let r = 0; r < 12; r++) t.push(make(g, g.int(2, 10), g.bool(), 4));
    for (let r = 0; r < 4; r++) t.push(make(g, g.int(1000, 5000), g.bool()));
    t.push(make(g, MAX_N, false, 20));
    t.push(make(g, 30_000, true, 20));
    t.push({ meetings: g.shuffle(Array.from({ length: 30_000 }, (_, i) => [i * 30_000, (i + 1) * 30_000])) });
    return t;
  },

  stress(g) {
    return make(g, g.int(0, 6), g.bool(), 3);
  },

  scale(g, n) {
    return make(g, Math.max(1, Math.min(MAX_N, n)), false, 5000);
  },

  validate({ meetings }) {
    const c = new Constraints().length(meetings, 0, MAX_N, 'meetings');
    for (const m of meetings) c.check(m.length === 2 && Number.isInteger(m[0]) && Number.isInteger(m[1]) && m[0]! >= 0 && m[0]! < m[1]! && m[1]! <= V, `meetings must be [start, end] with 0 <= start < end <= ${V}`);
    return c.result();
  },
});
