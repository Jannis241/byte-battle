import { Constraints, defineGenerator } from '../../src/core/gen';

type Input = { n: number };

const MAX = 2 ** 31 - 1;

export default defineGenerator<Input>({
  tests(g) {
    const fixed = [1, 2, 4, 7, 10, 13, 19, 20, 89, 100, 145, 1111111, 999_999_999, MAX, 2_147_483_646, 1_000_000_000, 3_999_999_999 % MAX];
    const t: Input[] = fixed.map((n) => ({ n }));
    for (let r = 0; r < 10; r++) t.push({ n: g.int(1, 1000) });
    for (let r = 0; r < 10; r++) t.push({ n: g.int(1, MAX) });
    return t;
  },

  stress(g) {
    return { n: g.bool() ? g.int(1, 500) : g.int(1, MAX) };
  },

  validate({ n }) {
    return new Constraints().intRange(n, 1, MAX, 'n').result();
  },
});
