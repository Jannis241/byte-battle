import { Constraints, defineGenerator } from '../../src/core/gen';

type Input = { n: number };

export default defineGenerator<Input>({
  tests() {
    return [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => ({ n }));
  },

  stress(g) {
    return { n: g.int(1, 5) };
  },

  scale(_g, n) {
    return { n: Math.max(1, Math.min(10, n)) };
  },

  validate({ n }) {
    return new Constraints().intRange(n, 1, 10, 'n').result();
  },
});
