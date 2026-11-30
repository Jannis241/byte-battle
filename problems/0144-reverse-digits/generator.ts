import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { x: number };

const MIN = -(2 ** 31);
const MAX = 2 ** 31 - 1;

export default defineGenerator<Input>({
  tests(g) {
    const fixed = [0, 1, -1, 10, -10, 120, -120, 123, 1_000_000_000, MAX, MIN, 1_534_236_469, -2_147_483_412, 1_463_847_412, -1_463_847_412, 2_147_447_412, 1_563_847_412, 999_999_999, 7];
    const t: Input[] = fixed.map((x) => ({ x }));
    for (let r = 0; r < 8; r++) t.push({ x: g.int(-1000, 1000) });
    for (let r = 0; r < 8; r++) t.push({ x: g.int(MIN, MAX) });
    for (let r = 0; r < 6; r++) t.push({ x: (g.bool() ? 1 : -1) * g.int(1_000_000_000, MAX) });
    return t;
  },

  stress(g) {
    return { x: g.bool() ? g.int(-100_000, 100_000) : g.int(MIN, MAX) };
  },

  validate({ x }) {
    return new Constraints().intRange(x, MIN, MAX, 'x').result();
  },
});
