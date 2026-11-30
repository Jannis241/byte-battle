import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { s: string };

const MAX_N = 100;
const LIMIT = 2n ** 31n - 1n;

function count(s: string): bigint {
  let prev2 = 1n;
  let prev1 = s[0] === '0' ? 0n : 1n;
  for (let i = 2; i <= s.length; i++) {
    let cur = 0n;
    if (s[i - 1] !== '0') cur += prev1;
    const two = Number(s.slice(i - 2, i));
    if (s[i - 2] !== '0' && two >= 10 && two <= 26) cur += prev2;
    prev2 = prev1;
    prev1 = cur;
  }
  return prev1;
}

/** Random digits (mostly 1 and 2 for many decodings), cut so that the answer fits in 32 bits. */
function make(g: Gen, n: number, digits: string): Input {
  let s = g.string(n, digits);
  while (count(s) > LIMIT) s = s.slice(0, -1);
  return { s };
}

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = ['0', '1', '10', '27', '100', '101', '110', '2611055971756562', '30', '1201234'].map((s) => ({ s }));
    for (let r = 0; r < 10; r++) t.push(make(g, g.int(1, 15), g.pick(['0123', '12', '0123456789'])));
    t.push({ s: '1'.repeat(45) });
    t.push({ s: '2'.repeat(45) });
    t.push(make(g, MAX_N, '123'));
    t.push(make(g, MAX_N, '0123456789'));
    t.push({ s: '1'.repeat(44) + '0' + '9'.repeat(55) });
    return t;
  },

  stress(g) {
    return make(g, g.int(1, 10), g.pick(['012', '1226', '0123456789']));
  },

  scale(g, n) {
    return make(g, Math.max(1, Math.min(MAX_N, n)), '3456789');
  },

  validate({ s }) {
    return new Constraints()
      .length(s, 1, MAX_N, 's')
      .check(/^[0-9]+$/.test(s), 's may only contain digits')
      .check(/^[0-9]+$/.test(s) && count(s) <= LIMIT, 'the answer must fit in a 32-bit signed integer')
      .result();
  },
});
