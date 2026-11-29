import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { broken: boolean[] };

const MAX_LEN = 100_000;

function stairs(g: Gen, length: number, pBroken: number): boolean[] {
  return g.array(length, (i) => i !== 0 && i !== length - 1 && g.bool(pBroken));
}

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [
      { broken: [false, false] },
      { broken: [false, false, false] },
      { broken: [false, true, false] },
      { broken: Array.from({ length: 11 }, () => false) },
      { broken: Array.from({ length: 46 }, () => false) },
      { broken: [false, false, true, true, false, false] },
      { broken: [false, true, false, true, false, true, false] },
    ];
    for (let r = 0; r < 10; r++) t.push({ broken: stairs(g, g.int(2, 40), g.pick([0, 0.1, 0.3])) });
    for (let r = 0; r < 4; r++) t.push({ broken: stairs(g, g.int(1000, 20_000), 0.05) });
    t.push({ broken: Array.from({ length: MAX_LEN }, () => false) });
    t.push({ broken: stairs(g, MAX_LEN, 0.02) });
    return t;
  },

  stress(g) {
    return { broken: stairs(g, g.int(2, 16), g.pick([0, 0.15, 0.3])) };
  },

  scale(g, n) {
    return { broken: stairs(g, Math.max(2, n), 0.02) };
  },

  validate({ broken }) {
    return new Constraints()
      .length(broken, 2, MAX_LEN, 'broken')
      .check(broken[0] === false && broken[broken.length - 1] === false, 'the first and the last step must not be broken')
      .result();
  },
});
