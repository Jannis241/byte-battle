import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { s: string; words: string[] };

const MAX_S = 300;
const MAX_WORDS = 1000;

function make(g: Gen, n: number, count: number, maxLen: number, alphabet: string, breakIt = g.bool()): Input {
  const words = new Set<string>();
  for (let tries = 0; words.size < count && tries < count * 20; tries++) words.add(g.string(g.int(1, maxLen), alphabet));
  const list = [...words];
  let s = '';
  while (s.length < n) s += g.pick(list);
  s = s.slice(0, n);
  if (breakIt) {
    const i = g.int(0, s.length - 1);
    s = s.slice(0, i) + g.string(1, alphabet) + s.slice(i + 1);
  }
  return { s, words: g.shuffle(list) };
}

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [
      { s: 'a', words: ['a'] },
      { s: 'a', words: ['b'] },
      { s: 'ab', words: ['a', 'b'] },
      { s: 'aaaaaaa', words: ['aaaa', 'aaa'] },
      { s: 'cars', words: ['car', 'ca', 'rs'] },
      { s: 'goalspecial', words: ['go', 'goal', 'goals', 'special'] },
    ];
    for (let r = 0; r < 10; r++) t.push(make(g, g.int(1, 20), g.int(1, 6), 4, 'ab'));
    for (let r = 0; r < 4; r++) t.push(make(g, MAX_S, g.int(50, MAX_WORDS), 20, 'abcdefghijklmnopqrstuvwxyz'));
    t.push({ s: 'a'.repeat(MAX_S - 1) + 'b', words: Array.from({ length: 10 }, (_, i) => 'a'.repeat(i + 1)) });
    t.push({ s: 'a'.repeat(MAX_S), words: Array.from({ length: 20 }, (_, i) => 'a'.repeat(i + 1)) });
    t.push(make(g, MAX_S, MAX_WORDS, 20, 'ab', true));
    t.push(make(g, MAX_S, MAX_WORDS, 20, 'ab', false));
    return t;
  },

  stress(g) {
    return make(g, g.int(1, 10), g.int(1, 4), 3, 'ab');
  },

  scale(g, n) {
    return { s: 'a'.repeat(Math.max(1, Math.min(MAX_S, n)) - 1) + 'b', words: Array.from({ length: 20 }, (_, i) => 'a'.repeat(i + 1)) };
  },

  validate({ s, words }) {
    const c = new Constraints().length(s, 1, MAX_S, 's').length(words, 1, MAX_WORDS, 'words');
    for (const w of words) c.length(w, 1, 20, 'words[i]');
    c.check(/^[a-z]+$/.test(s) && words.every((w) => /^[a-z]+$/.test(w)), 'only lowercase English letters are allowed');
    c.check(new Set(words).size === words.length, 'words must be distinct');
    return c.result();
  },
});
