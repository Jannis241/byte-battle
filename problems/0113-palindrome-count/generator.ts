import { Constraints, defineGenerator } from '../../src/core/gen';

type Input = { s: string };

const MAX_N = 2000;

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = ['a', 'ab', 'aa', 'aba', 'abba', 'abcd', 'racecar', 'aaaaaaaaaa'].map((s) => ({ s }));
    for (let r = 0; r < 10; r++) t.push({ s: g.string(g.int(1, 25), 'ab') });
    for (let r = 0; r < 4; r++) t.push({ s: g.string(g.int(200, MAX_N), 'abc') });
    t.push({ s: 'a'.repeat(MAX_N) });
    t.push({ s: g.string(MAX_N, 'ab') });
    t.push({ s: g.string(MAX_N, 'abcdefghijklmnopqrstuvwxyz') });
    return t;
  },

  stress(g) {
    return { s: g.string(g.int(1, 10), 'ab') };
  },

  scale(g, n) {
    return { s: 'a'.repeat(Math.max(1, Math.min(MAX_N, n))) };
  },

  validate({ s }) {
    return new Constraints().length(s, 1, MAX_N, 's').check(/^[a-z]+$/.test(s), 'only lowercase English letters are allowed').result();
  },
});
