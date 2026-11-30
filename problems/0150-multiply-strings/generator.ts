import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { a: string; b: string };

const MAX = 1000;

function num(g: Gen, len: number): string {
  if (len === 1) return String(g.int(0, 9));
  return String(g.int(1, 9)) + g.string(len - 1, '0123456789');
}

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [
      ['0', '0'], ['0', '12345'], ['1', '1'], ['9', '9'], ['10', '10'], ['99', '99'], ['123', '456'], ['100000', '1'], ['2', '50'], ['999999999', '999999999'],
    ].map(([a, b]) => ({ a: a!, b: b! }));
    for (let r = 0; r < 10; r++) t.push({ a: num(g, g.int(1, 6)), b: num(g, g.int(1, 6)) });
    for (let r = 0; r < 4; r++) t.push({ a: num(g, g.int(50, 500)), b: num(g, g.int(50, 500)) });
    t.push({ a: '9'.repeat(MAX), b: '9'.repeat(MAX) });
    t.push({ a: num(g, MAX), b: num(g, MAX) });
    t.push({ a: '1' + '0'.repeat(MAX - 1), b: num(g, MAX) });
    t.push({ a: num(g, MAX), b: '0' });
    return t;
  },

  stress(g) {
    return { a: num(g, g.int(1, 8)), b: num(g, g.int(1, 8)) };
  },

  scale(g, n) {
    const len = Math.max(1, Math.min(MAX, Math.round(Math.sqrt(n) * 3)));
    return { a: num(g, len), b: num(g, len) };
  },

  validate({ a, b }) {
    const ok = (s: string) => s.length >= 1 && s.length <= MAX && /^(0|[1-9][0-9]*)$/.test(s);
    return new Constraints().check(ok(a) && ok(b), `a and b are numbers with 1 to ${MAX} digits and no leading zeros`).result();
  },
});
