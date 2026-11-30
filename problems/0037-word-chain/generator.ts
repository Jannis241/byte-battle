import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { start: string; goal: string; words: string[] };

const MAX_LEN = 10;
const MAX_WORDS = 5000;

/** A random walk of one-letter changes plus random noise words. */
function puzzle(g: Gen, len: number, steps: number, noise: number, alphabet: string, reachable = true): Input {
  const start = g.string(len, alphabet);
  const set = new Set<string>();
  let w = start;
  for (let i = 0; i < steps; i++) {
    const pos = g.int(0, len - 1);
    let ch = g.pick([...alphabet]);
    if (ch === w[pos]) ch = alphabet[(alphabet.indexOf(ch) + 1) % alphabet.length]!;
    w = w.slice(0, pos) + ch + w.slice(pos + 1);
    if (w !== start) set.add(w);
  }
  const goal = w === start ? (start[0] === alphabet[0] ? alphabet[1]! : alphabet[0]!) + start.slice(1) : w;
  set.add(goal);
  for (let i = 0; i < noise && set.size < MAX_WORDS; i++) {
    const x = g.string(len, alphabet);
    if (x !== start) set.add(x);
  }
  if (!reachable) {
    set.delete(goal);
    // the list must not be empty; start itself keeps the goal unreachable
    if (set.size === 0) set.add(start);
  }
  return { start, goal, words: g.shuffle([...set]).slice(0, MAX_WORDS) };
}

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [
      { start: 'a', goal: 'b', words: ['b'] },
      { start: 'a', goal: 'c', words: ['a', 'b'] },
      { start: 'ab', goal: 'cd', words: ['ad', 'cd'] },
      { start: 'ab', goal: 'cd', words: ['cb', 'cd'] },
      { start: 'ab', goal: 'cd', words: ['ab', 'cd'] },
      { start: 'hit', goal: 'cog', words: ['hot', 'dot', 'dog', 'lot', 'log', 'cog'] },
      { start: 'hit', goal: 'cog', words: ['hot', 'dot', 'dog', 'lot', 'log'] },
      { start: 'aaa', goal: 'bbb', words: ['aab', 'abb', 'bbb', 'baa', 'bba'] },
    ];
    for (let r = 0; r < 12; r++) t.push(puzzle(g, g.int(1, 4), g.int(1, 8), g.int(0, 15), 'abcd', g.bool(0.8)));
    for (let r = 0; r < 4; r++) t.push(puzzle(g, g.int(3, 6), g.int(5, 40), g.int(200, 1500), 'abcdef', g.bool(0.8)));
    t.push(puzzle(g, 5, 200, MAX_WORDS, 'abcde'));
    t.push(puzzle(g, MAX_LEN, 300, MAX_WORDS, 'ab'));
    t.push(puzzle(g, 4, 30, MAX_WORDS, 'abcdefghij'));
    t.push(puzzle(g, 6, 100, MAX_WORDS, 'abcdef', false));
    return t;
  },

  stress(g) {
    return puzzle(g, g.int(1, 3), g.int(1, 4), g.int(0, 6), 'abc', g.bool(0.8));
  },

  scale(g, n) {
    return puzzle(g, 5, 50, Math.max(1, Math.min(MAX_WORDS, n)), 'abcdefgh');
  },

  validate({ start, goal, words }) {
    const c = new Constraints().length(start, 1, MAX_LEN, 'start').length(words, 1, MAX_WORDS, 'words');
    c.check(goal.length === start.length, 'goal must have the length of start');
    c.check(start !== goal, 'start and goal must be different');
    c.check(new Set(words).size === words.length, 'the words must be different');
    for (const w of [start, goal, ...words]) {
      c.check(/^[a-z]+$/.test(w), 'only lowercase English letters are allowed');
      c.check(w.length === start.length, 'all words must have the same length');
    }
    return c.result();
  },
});
