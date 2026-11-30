import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { a: number; b: number };

const MIN = -(2 ** 31);
const MAX = 2 ** 31 - 1;

function pair(g: Gen, lo: number, hi: number): Input {
  const a = g.int(lo, hi);
  const b = g.int(Math.max(lo, MIN - a), Math.min(hi, MAX - a));
  return { a, b };
}

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [
      { a: 0, b: 0 }, { a: 1, b: 0 }, { a: 0, b: -1 }, { a: -1, b: 1 }, { a: -1, b: -1 }, { a: MAX, b: 0 }, { a: MIN, b: 0 },
      { a: MAX, b: MIN }, { a: MAX - 1, b: 1 }, { a: MIN + 1, b: -1 }, { a: 1 << 30, b: 1 << 30 - 0 }, { a: 12345, b: -67890 },
    ].map(({ a, b }) => ({ a, b: Math.max(MIN - Math.min(0, a), Math.min(MAX - Math.max(0, a), b)) }));
    for (let r = 0; r < 10; r++) t.push(pair(g, -20, 20));
    for (let r = 0; r < 10; r++) t.push(pair(g, MIN, MAX));
    return t;
  },

  stress(g) {
    return g.bool() ? pair(g, -50, 50) : pair(g, MIN, MAX);
  },

  validate({ a, b }) {
    return new Constraints().intRange(a, MIN, MAX, 'a').intRange(b, MIN, MAX, 'b').intRange(a + b, MIN, MAX, 'a + b').result();
  },
});
