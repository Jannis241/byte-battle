import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { board: string[][] };

const MAX = 200;

const random = (g: Gen, rows: number, cols: number, pO: number): Input => ({ board: Array.from({ length: rows }, () => Array.from({ length: cols }, () => (g.bool(pO) ? 'O' : 'X'))) });

/** All O inside an X frame: one huge captured region. */
function framed(rows: number, cols: number, gap: boolean): Input {
  const board = Array.from({ length: rows }, (_, r) => Array.from({ length: cols }, (_, c) => (r === 0 || c === 0 || r === rows - 1 || c === cols - 1 ? 'X' : 'O')));
  if (gap) board[0]![Math.floor(cols / 2)] = 'O'; // one opening: nothing is captured
  return { board };
}

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [
      { board: [['X']] },
      { board: [['O', 'O'], ['O', 'O']] },
      { board: [['X', 'X', 'X'], ['X', 'O', 'X'], ['X', 'X', 'X']] },
      { board: [['X', 'X', 'X'], ['X', 'O', 'O'], ['X', 'X', 'X']] },
    ];
    for (let r = 0; r < 10; r++) t.push(random(g, g.int(1, 7), g.int(1, 7), g.pick([0.3, 0.5, 0.7])));
    for (let r = 0; r < 4; r++) t.push(random(g, g.int(50, MAX), g.int(50, MAX), g.pick([0.4, 0.6])));
    t.push(framed(MAX, MAX, false));
    t.push(framed(MAX, MAX, true));
    t.push(random(g, MAX, MAX, 0.55));
    return t;
  },

  stress(g) {
    return random(g, g.int(1, 5), g.int(1, 5), 0.6);
  },

  scale(g, n) {
    const side = Math.max(3, Math.min(MAX, Math.round(Math.sqrt(n))));
    return framed(side, side, false);
  },

  validate({ board }) {
    const c = new Constraints().length(board, 1, MAX, 'rows');
    const cols = board[0]?.length ?? 0;
    c.check(cols >= 1 && cols <= MAX && board.every((row) => row.length === cols), `rows must have the same length (1 to ${MAX})`);
    c.check(board.every((row) => row.every((x) => x === 'X' || x === 'O')), "cells must be 'X' or 'O'");
    return c.result();
  },
});
