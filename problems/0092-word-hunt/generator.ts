import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { board: string[][]; words: string[] };

const MAX_SIDE = 12;
const MAX_WORDS = 30_000;
const MAX_LEN = 10;
const ALL = 'abcdefghijklmnopqrstuvwxyz';

const grid = (g: Gen, rows: number, cols: number, alphabet: string) => Array.from({ length: rows }, () => [...g.string(cols, alphabet)]);

/** The letters along a random self-avoiding walk of up to `len` cells. */
function walk(g: Gen, board: string[][], len: number): string {
  const rows = board.length;
  const cols = board[0]!.length;
  let r = g.int(0, rows - 1);
  let c = g.int(0, cols - 1);
  const used = new Set([r * cols + c]);
  let word = board[r]![c]!;
  while (word.length < len) {
    const options = [
      [r + 1, c],
      [r - 1, c],
      [r, c + 1],
      [r, c - 1],
    ].filter(([y, x]) => y! >= 0 && y! < rows && x! >= 0 && x! < cols && !used.has(y! * cols + x!));
    if (!options.length) break;
    [r, c] = g.pick(options) as [number, number];
    used.add(r * cols + c);
    word += board[r]![c]!;
  }
  return word;
}

function make(g: Gen, rows: number, cols: number, count: number, alphabet: string, wordAlphabet = alphabet): Input {
  const board = grid(g, rows, cols, alphabet);
  const words = new Set<string>();
  for (let tries = 0; words.size < count && tries < count * 20; tries++) {
    const kind = g.int(0, 2);
    let w = kind === 0 ? walk(g, board, g.int(1, MAX_LEN)) : kind === 1 ? g.string(g.int(1, MAX_LEN), wordAlphabet) : walk(g, board, g.int(2, MAX_LEN));
    if (kind === 2) w = w.slice(0, -1) + g.string(1, wordAlphabet); // probably not on the board
    words.add(w);
  }
  return { board, words: g.shuffle([...words]) };
}

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [
      { board: [['a']], words: ['a'] },
      { board: [['a']], words: ['b', 'aa'] },
      { board: [['a', 'a']], words: ['aaa', 'aa', 'a'] },
      { board: [['a', 'b'], ['c', 'd']], words: ['abdc', 'acdb', 'abcd', 'ad', 'ba', 'dcab'] },
      { board: [['o', 'a', 'b', 'n'], ['o', 't', 'a', 'e'], ['a', 'h', 'k', 'r'], ['a', 'f', 'l', 'v']], words: ['oa', 'oaa', 'oat', 'oath', 'oathk'] },
    ];
    for (let r = 0; r < 10; r++) t.push(make(g, g.int(1, 5), g.int(1, 5), g.int(1, 30), 'abc'));
    for (let r = 0; r < 4; r++) t.push(make(g, g.int(6, 12), g.int(6, 12), g.int(500, 3000), 'abcdef'));
    t.push(make(g, MAX_SIDE, MAX_SIDE, MAX_WORDS, ALL));
    t.push(make(g, MAX_SIDE, MAX_SIDE, MAX_WORDS, 'abcde'));
    // all walks stay alive in the trie: every prefix of a^9 exists, but no word is ever completed
    const aa = Array.from({ length: MAX_SIDE }, () => Array.from({ length: MAX_SIDE }, () => 'a'));
    t.push({ board: aa, words: ['a'.repeat(9) + 'b', 'a'.repeat(8) + 'c', 'b'] });
    // 50 words sharing a long traceable prefix, none of them on the board
    t.push({ board: aa, words: [...'bcdefghijklmnopqrstuvwxyz'].flatMap((x) => ['a'.repeat(9) + x, 'a'.repeat(8) + x]) });
    t.push({ board: aa, words: Array.from({ length: MAX_LEN }, (_, i) => 'a'.repeat(i + 1)) });
    // every a/b word up to length 10: searching them one by one repeats the same walks
    const ab: string[] = [];
    for (let len = 1; len <= MAX_LEN; len++) for (let m = 0; m < 1 << len; m++) ab.push(m.toString(2).padStart(len, '0').replace(/0/g, 'a').replace(/1/g, 'b'));
    t.push({ board: grid(g, MAX_SIDE, MAX_SIDE, 'ab'), words: g.shuffle(ab) });
    const random = new Set<string>();
    while (random.size < MAX_WORDS) random.add(g.string(g.int(6, MAX_LEN), 'abcd'));
    t.push({ board: grid(g, MAX_SIDE, MAX_SIDE, 'abcd'), words: [...random] });
    return t;
  },

  stress(g) {
    return make(g, g.int(1, 4), g.int(1, 4), g.int(1, 8), 'ab');
  },

  scale(g, n) {
    return make(g, MAX_SIDE, MAX_SIDE, Math.max(1, Math.min(MAX_WORDS, n)), ALL);
  },

  validate({ board, words }) {
    const c = new Constraints().length(board, 1, MAX_SIDE, 'rows').length(words, 1, MAX_WORDS, 'words');
    const cols = board[0]?.length ?? 0;
    c.check(cols >= 1 && cols <= MAX_SIDE && board.every((row) => row.length === cols), `rows must have the same length (1 to ${MAX_SIDE})`);
    c.check(board.every((row) => row.every((ch) => /^[a-z]$/.test(ch))), 'the board may only contain lowercase letters');
    for (const w of words) c.length(w, 1, MAX_LEN, 'words[i]');
    c.check(words.every((w) => /^[a-z]+$/.test(w)), 'words may only contain lowercase letters');
    c.check(new Set(words).size === words.length, 'words must be distinct');
    return c.result();
  },
});
