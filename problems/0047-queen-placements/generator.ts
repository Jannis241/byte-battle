import { Constraints, defineGenerator } from '../../src/core/gen';

type Input = { n: number };

const MAX_N = 12;

export default defineGenerator<Input>({
  tests() {
    return Array.from({ length: MAX_N }, (_, i) => ({ n: i + 1 }));
  },

  stress(g) {
    return { n: g.int(1, 7) };
  },

  scale(_g, n) {
    return { n: Math.max(1, Math.min(MAX_N, n)) };
  },

  validate({ n }) {
    return new Constraints().intRange(n, 1, MAX_N, 'n').result();
  },
});
