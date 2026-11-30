import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { votes: number[] };

const MAX_N = 100_000;
const V = 1_000_000_000;

function election(g: Gen, n: number, lo = -V, hi = V): Input {
  const winner = g.int(lo, hi);
  // usually a bare majority (the hard case), sometimes more
  const least = Math.floor(n / 2) + 1;
  const wins = g.bool() ? least : g.int(least, n);
  const others = Array.from({ length: n - wins }, () => {
    let v = g.int(lo, hi);
    if (v === winner) v = winner === hi ? lo : winner + 1;
    return v;
  });
  return { votes: g.shuffle([...Array.from({ length: wins }, () => winner), ...others]) };
}

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [
      { votes: [1] },
      { votes: [-V] },
      { votes: [5, 5] },
      { votes: [3, 3, 4] },
      { votes: [4, 3, 3] },
      { votes: [1, 2, 1, 2, 1] },
      { votes: [7, 1, 7, 2, 7] },
    ];
    for (let r = 0; r < 12; r++) t.push(election(g, g.int(1, 25), -5, 5));
    for (let r = 0; r < 4; r++) t.push(election(g, g.int(1000, 20_000)));
    t.push(election(g, MAX_N));
    t.push(election(g, MAX_N - 1, -3, 3));
    t.push({ votes: Array.from({ length: MAX_N }, (_, i) => (i < MAX_N / 2 ? i : V)).concat([V]).slice(1) });
    return t;
  },

  stress(g) {
    return election(g, g.int(1, 9), -3, 3);
  },

  scale(g, n) {
    return election(g, Math.max(1, Math.min(MAX_N, n)));
  },

  validate({ votes }) {
    const c = new Constraints().length(votes, 1, MAX_N, 'votes');
    for (const x of votes) c.intRange(x, -V, V, 'votes[i]');
    const count = new Map<number, number>();
    for (const x of votes) count.set(x, (count.get(x) ?? 0) + 1);
    c.check([...count.values()].some((k) => k > votes.length / 2), 'one value must occur more than half of the time');
    return c.result();
  },
});
