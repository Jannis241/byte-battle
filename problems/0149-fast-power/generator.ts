import { Constraints, defineGenerator } from '../../src/core/gen';

type Input = { base: number; exponent: number };

const MAX_BASE = 1_000_000_000;
const MAX_EXP = 1_000_000_000_000_000;
const MOD = 1_000_000_007;

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [
      { base: 0, exponent: 0 }, { base: 0, exponent: 5 }, { base: 1, exponent: MAX_EXP }, { base: 5, exponent: 1 },
      { base: 2, exponent: 30 }, { base: 2, exponent: 31 }, { base: 2, exponent: 62 }, { base: 7, exponent: 13 },
      { base: MAX_BASE, exponent: 2 }, { base: MOD - 1 - 7, exponent: 3 }, { base: MAX_BASE, exponent: MAX_EXP },
      { base: 3, exponent: MOD - 1 }, { base: 2, exponent: 2 ** 49 }, { base: 123_456_789, exponent: 2 ** 49 - 1 },
    ];
    for (let r = 0; r < 8; r++) t.push({ base: g.int(0, 100), exponent: g.int(0, 60) });
    for (let r = 0; r < 8; r++) t.push({ base: g.int(0, MAX_BASE), exponent: g.int(0, 2 ** 19) * 2 ** 30 + g.int(0, 2 ** 30 - 1) });
    return t;
  },

  stress(g) {
    return { base: g.bool() ? g.int(0, 20) : g.int(0, MAX_BASE), exponent: g.int(0, 2000) };
  },

  validate({ base, exponent }) {
    return new Constraints()
      .check(Number.isSafeInteger(base) && base >= 0 && base <= MAX_BASE, `0 <= base <= ${MAX_BASE}`)
      .check(Number.isSafeInteger(exponent) && exponent >= 0 && exponent <= MAX_EXP, '0 <= exponent <= 10^15')
      .result();
  },
});
