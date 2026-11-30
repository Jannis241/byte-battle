import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { s: string; k: number };

const MAX_N = 100_000;
const UPPER = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

function make(g: Gen, n: number, alphabet: string, kMax: number): Input {
  return { s: g.string(n, alphabet), k: g.int(0, Math.min(n, kMax)) };
}

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [
      { s: 'A', k: 0 },
      { s: 'A', k: 1 },
      { s: 'AB', k: 0 },
      { s: 'AB', k: 1 },
      { s: 'AAAA', k: 0 },
      { s: 'ABCDE', k: 1 },
      { s: 'ABBB', k: 2 },
      { s: 'BAAAB', k: 2 },
    ];
    for (let r = 0; r < 12; r++) t.push(make(g, g.int(1, 30), 'AB', 4));
    for (let r = 0; r < 4; r++) t.push(make(g, g.int(1000, 20_000), 'ABCD', 500));
    t.push(make(g, MAX_N, UPPER, 1000));
    t.push(make(g, MAX_N, 'AB', 30_000));
    t.push({ s: 'A'.repeat(MAX_N), k: 0 });
    t.push({ s: g.string(MAX_N, UPPER), k: MAX_N });
    return t;
  },

  stress(g) {
    return make(g, g.int(1, 10), 'ABC', 3);
  },

  scale(g, n) {
    const len = Math.max(1, Math.min(MAX_N, n));
    return { s: g.string(len, 'ABC'), k: Math.floor(len / 10) };
  },

  validate({ s, k }) {
    const c = new Constraints().length(s, 1, MAX_N, 's').intRange(k, 0, s.length, 'k');
    c.check(/^[A-Z]+$/.test(s), 's may only contain uppercase English letters');
    return c.result();
  },
});
