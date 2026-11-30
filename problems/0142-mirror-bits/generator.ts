import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { n: number };

const MAX = 2 ** 32 - 1;

export default defineGenerator<Input>({
  tests(g) {
    const fixed = [0, 1, 2, 3, MAX, 2 ** 31, 2 ** 31 - 1, 43_261_596, 4_294_967_293, 0xf0f0f0f0, 0x0000ffff, 0x80000001, 6, 1024];
    const t: Input[] = fixed.map((n) => ({ n }));
    for (let r = 0; r < 12; r++) t.push({ n: g.int(0, 2 ** 16) * 2 ** 16 + g.int(0, 2 ** 16 - 1) });
    for (let r = 0; r < 6; r++) t.push({ n: g.int(0, 255) });
    return t;
  },

  stress(g) {
    return { n: g.bool() ? g.int(0, 1000) : g.int(0, 2 ** 16 - 1) * 2 ** 16 + g.int(0, 2 ** 16 - 1) };
  },

  validate({ n }) {
    return new Constraints().check(Number.isInteger(n) && n >= 0 && n <= MAX, `0 <= n <= ${MAX}`).result();
  },
});
