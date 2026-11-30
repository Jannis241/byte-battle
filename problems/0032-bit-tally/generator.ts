import { Constraints, defineGenerator } from '../../src/core/gen';

type Input = { n: number };

const MAX_N = 100_000;

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [0, 1, 2, 3, 4, 7, 8, 15, 16, 31, 32, 63, 64, 100, 127, 128, 255, 256, 1023, 1024].map((n) => ({ n }));
    for (let r = 0; r < 6; r++) t.push({ n: g.int(5, 5000) });
    t.push({ n: 65_535 });
    t.push({ n: 65_536 });
    t.push({ n: MAX_N - 1 });
    t.push({ n: MAX_N });
    return t;
  },

  stress(g) {
    return { n: g.int(0, 40) };
  },

  scale(_g, n) {
    return { n: Math.min(MAX_N, Math.max(0, n)) };
  },

  validate({ n }) {
    return new Constraints().intRange(n, 0, MAX_N, 'n').result();
  },
});
