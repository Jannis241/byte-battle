import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { words: string[] };

const MAX_WORDS = 10_000;
const MAX_LEN = 100;
const MAX_CHARS = 200_000;
const ABC = 'abcdefghijklmnopqrstuvwxyz';

/** Random words over a hidden alphabet, sorted in that alphabet. */
function sortedWords(g: Gen, count: number, letters: number, maxLen: number, sharedPrefix = 0): { words: string[]; alphabet: string } {
  const alphabet = g.shuffle([...ABC]).slice(0, letters).join('');
  const rank = new Map([...alphabet].map((c, i) => [c, i]));
  const prefixes = Array.from({ length: Math.max(1, Math.floor(count / 20)) }, () => g.string(sharedPrefix, alphabet));
  const words = Array.from({ length: count }, () => g.pick(prefixes) + g.string(g.int(1, maxLen), alphabet));
  words.sort((a, b) => {
    for (let i = 0; i < Math.min(a.length, b.length); i++) if (a[i] !== b[i]) return rank.get(a[i]!)! - rank.get(b[i]!)!;
    return a.length - b.length;
  });
  return { words, alphabet };
}

/** Swap two neighbouring words – usually creates a contradiction. */
function spoil(g: Gen, words: string[]): string[] {
  if (words.length < 2) return words;
  const w = [...words];
  const i = g.int(0, w.length - 2);
  [w[i], w[i + 1]] = [w[i + 1]!, w[i]!];
  return w;
}

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [
      ['a'],
      ['ab', 'ab'],
      ['ba', 'ab'],
      ['ab', 'a'],
      ['abc', 'abd', 'abe'],
      ['x', 'y', 'x'],
      ['ac', 'ab', 'zc', 'zb'],
      ['caa', 'aaa', 'aab'],
      ['z', 'z', 'zz'],
      ['abcdefghijklmnopqrstuvwxyz'],
    ].map((words) => ({ words }));
    for (let r = 0; r < 12; r++) {
      const { words } = sortedWords(g, g.int(1, 8), g.int(1, 5), 4);
      t.push({ words: g.bool(0.3) ? spoil(g, words) : words });
    }
    for (let r = 0; r < 4; r++) {
      const { words } = sortedWords(g, g.int(500, 3000), g.int(5, 26), 12, g.int(0, 5));
      t.push({ words: r === 3 ? spoil(g, words) : words });
    }
    // the full alphabet as a chain: each neighbour pair reveals the next letter
    const chain = sortedWords(g, 2, 26, 1).alphabet;
    t.push({ words: [...chain].map((c) => c.repeat(MAX_LEN)) });
    t.push({ words: sortedWords(g, MAX_WORDS, 26, 18, 0).words });
    t.push({ words: sortedWords(g, MAX_WORDS, 26, 10, 8).words });
    t.push({ words: [...sortedWords(g, MAX_WORDS - 1, 26, 10, 0).words, 'a'] });
    return t;
  },

  stress(g) {
    const { words } = sortedWords(g, g.int(1, 6), g.int(1, 4), 3);
    return { words: g.bool(0.3) ? spoil(g, words) : words };
  },

  scale(g, n) {
    return { words: sortedWords(g, Math.max(1, Math.min(MAX_WORDS, Math.floor(n / 10))), 26, 18).words };
  },

  validate({ words }) {
    const c = new Constraints().length(words, 1, MAX_WORDS, 'words');
    let total = 0;
    for (const w of words) {
      c.check(w.length >= 1 && w.length <= MAX_LEN, `1 <= words[i].length <= ${MAX_LEN}`).check(/^[a-z]+$/.test(w), 'words consist of lowercase letters');
      total += w.length;
    }
    c.check(total <= MAX_CHARS, `at most ${MAX_CHARS} characters in total`);
    return c.result();
  },
});
