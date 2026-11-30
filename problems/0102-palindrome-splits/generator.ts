import { Constraints, defineGenerator } from '../../src/core/gen';

type Input = { s: string };

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = ['a', 'ab', 'aa', 'aba', 'abba', 'racecar', 'abcdefghijklmnop', 'aaaaaaaaaaaaaa', 'abacabadabacaba', 'abbaabbaabbaabba'].map((s) => ({ s }));
    for (let r = 0; r < 10; r++) t.push({ s: g.string(g.int(2, 10), 'ab') });
    for (let r = 0; r < 4; r++) t.push({ s: g.string(16, 'abc') });
    return t;
  },

  stress(g) {
    return { s: g.string(g.int(1, 8), 'ab') };
  },

  scale(g, n) {
    return { s: g.string(Math.max(1, Math.min(16, n)), 'ab') };
  },

  validate({ s }) {
    return new Constraints().length(s, 1, 16, 's').check(/^[a-z]+$/.test(s), 'only lowercase English letters are allowed').result();
  },
});
