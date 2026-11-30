import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { board: string[][]; word: string };

const MAX_SIDE = 6;
const MAX_LEN = 15;

const grid = (g: Gen, rows: number, cols: number, alphabet: string) => Array.from({ length: rows }, () => [...g.string(cols, alphabet)]);

/** Letters along a random self-avoiding walk of up to `len` cells. */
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

function make(g: Gen, rows: number, cols: number, alphabet: string): Input {
  const board = grid(g, rows, cols, alphabet);
  let word = walk(g, board, g.int(1, MAX_LEN));
  const kind = g.int(0, 2);
  if (kind === 1) {
    const i = g.int(0, word.length - 1);
    word = word.slice(0, i) + g.string(1, alphabet) + word.slice(i + 1); // maybe no longer traceable
  } else if (kind === 2) {
    word = g.string(word.length, alphabet); // usually not traceable
  }
  return { board, word };
}

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [
      { board: [['a']], word: 'a' },
      { board: [['a']], word: 'aa' },
      { board: [['a', 'b']], word: 'ba' },
      { board: [['a', 'b'], ['c', 'd']], word: 'abdc' },
      { board: [['a', 'b'], ['c', 'd']], word: 'abcd' },
      { board: [['a', 'A']], word: 'aa' },
      { board: [['C', 'A', 'A'], ['A', 'A', 'A'], ['B', 'C', 'D']], word: 'AAB' },
    ];
    for (let r = 0; r < 10; r++) t.push(make(g, g.int(1, 4), g.int(1, 4), 'ab'));
    for (let r = 0; r < 6; r++) t.push(make(g, MAX_SIDE, MAX_SIDE, g.pick(['abc', 'ABCDEF', 'abcdefghijklmnopqrstuvwxyz'])));
    const aa = Array.from({ length: MAX_SIDE }, () => Array.from({ length: MAX_SIDE }, () => 'A'));
    t.push({ board: aa, word: 'A'.repeat(MAX_LEN) });
    t.push({ board: aa, word: 'A'.repeat(13) + 'B' });
    const corner = aa.map((row) => [...row]);
    corner[MAX_SIDE - 1]![MAX_SIDE - 1] = 'B';
    t.push({ board: corner, word: 'B' + 'A'.repeat(14) });
    return t;
  },

  stress(g) {
    return make(g, g.int(1, 3), g.int(1, 3), 'ab');
  },

  scale(g, n) {
    const side = Math.max(1, Math.min(MAX_SIDE, Math.round(Math.sqrt(n))));
    return make(g, side, side, 'abc');
  },

  validate({ board, word }) {
    const c = new Constraints().length(board, 1, MAX_SIDE, 'rows').length(word, 1, MAX_LEN, 'word');
    const cols = board[0]?.length ?? 0;
    c.check(cols >= 1 && cols <= MAX_SIDE && board.every((row) => row.length === cols), `rows must have the same length (1 to ${MAX_SIDE})`);
    c.check(board.every((row) => row.every((ch) => /^[a-zA-Z]$/.test(ch))) && /^[a-zA-Z]+$/.test(word), 'only English letters are allowed');
    return c.result();
  },
});
