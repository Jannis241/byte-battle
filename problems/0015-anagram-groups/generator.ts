import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { words: string[] };

const MAX_WORDS = 10_000;
const MAX_LEN = 100;
const LETTERS = 'abcdefghijklmnopqrstuvwxyz';

/** Words drawn from a few base words and their shuffled letters, so that groups form. */
function words(g: Gen, count: number, bases: number, maxLen: number, alphabet = LETTERS): string[] {
  const roots = g.array(bases, () => g.string(g.int(0, maxLen), alphabet));
  return g.array(count, () => g.shuffle(g.pick(roots).split('')).join(''));
}

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [
      { words: ['a'] },
      { words: ['', ''] },
      { words: ['', 'b', ''] },
      { words: ['abc', 'bca', 'cab', 'xyz'] },
      { words: ['aab', 'aba', 'abb'] },
      { words: ['listen', 'silent', 'enlist', 'google', 'gooegl'] },
      { words: ['x', 'x', 'x', 'x'] },
      { words: ['a'.repeat(MAX_LEN), 'a'.repeat(MAX_LEN - 1) + 'b', 'b' + 'a'.repeat(MAX_LEN - 1)] },
    ];
    for (let r = 0; r < 10; r++) t.push({ words: words(g, g.int(1, 30), g.int(1, 6), 6, 'abcd') });
    for (let r = 0; r < 3; r++) t.push({ words: words(g, g.int(500, 3000), g.int(50, 500), 20) });
    t.push({ words: words(g, MAX_WORDS, 2000, 12) });
    t.push({ words: words(g, MAX_WORDS, 30, 8, 'abc') });
    t.push({ words: g.array(2000, () => g.string(MAX_LEN, LETTERS)) });
    return t;
  },

  stress(g) {
    return { words: words(g, g.int(1, 8), g.int(1, 4), 4, 'ab') };
  },

  scale(g, n) {
    const count = Math.max(1, Math.min(MAX_WORDS, n));
    return { words: words(g, count, Math.max(1, count >> 3), 10) };
  },

  validate({ words: list }) {
    const c = new Constraints().length(list, 1, MAX_WORDS, 'words');
    for (const w of list) {
      c.length(w, 0, MAX_LEN, 'words[i]');
      c.check(/^[a-z]*$/.test(w), 'words may only contain lowercase English letters');
    }
    return c.result();
  },
});
