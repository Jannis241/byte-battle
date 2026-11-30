import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { board: string[][] };

/** A random complete Sudoku: a base pattern with shuffled digits, bands, stacks, rows and columns. */
function solution(g: Gen): number[][] {
  const digits = g.shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]);
  const order = () => g.shuffle([0, 1, 2]).flatMap((band) => g.shuffle([0, 1, 2]).map((i) => band * 3 + i));
  const rows = order();
  const cols = order();
  return rows.map((r) => cols.map((c) => digits[(r * 3 + Math.floor(r / 3) + c) % 9]!));
}

function board(g: Gen, filled: number, broken: boolean): Input {
  const full = solution(g);
  const b = full.map((row) => row.map((d) => (g.bool(filled) ? String(d) : '.')));
  if (broken) {
    // copy a digit into an empty cell of the same row, column or box
    const r = g.int(0, 8);
    const c = g.int(0, 8);
    const d = String(full[r]![c]!);
    const kind = g.int(0, 2);
    let rr = r;
    let cc = c;
    if (kind === 0) cc = (c + g.int(1, 8)) % 9;
    else if (kind === 1) rr = (r + g.int(1, 8)) % 9;
    else {
      rr = Math.floor(r / 3) * 3 + ((r % 3) + g.int(1, 2)) % 3;
      cc = Math.floor(c / 3) * 3 + ((c % 3) + g.int(0, 2)) % 3;
    }
    b[r]![c] = d;
    b[rr]![cc] = d;
  }
  return { board: b };
}

export default defineGenerator<Input>({
  tests(g) {
    const empty = Array.from({ length: 9 }, () => Array.from({ length: 9 }, () => '.'));
    const t: Input[] = [{ board: empty }];
    const diag = empty.map((row, r) => row.map((_, c) => (r === c ? String(r + 1) : '.')));
    t.push({ board: diag });
    const sameRow = empty.map((row) => [...row]);
    sameRow[4]![0] = '7';
    sameRow[4]![8] = '7';
    t.push({ board: sameRow });
    const sameBox = empty.map((row) => [...row]);
    sameBox[6]![6] = '2';
    sameBox[8]![8] = '2';
    t.push({ board: sameBox });
    const notSameBox = empty.map((row) => [...row]);
    notSameBox[2]![2] = '9';
    notSameBox[3]![3] = '9';
    t.push({ board: notSameBox });
    t.push({ board: solution(g).map((row) => row.map(String)) });
    for (let r = 0; r < 24; r++) t.push(board(g, g.pick([0.2, 0.4, 0.6, 0.9]), g.bool()));
    return t;
  },

  stress(g) {
    return board(g, g.pick([0.3, 0.6, 1]), g.bool());
  },

  scale(g) {
    return board(g, 0.5, false);
  },

  validate({ board: b }) {
    const c = new Constraints().length(b, 9, 9, 'board');
    for (const row of b) {
      c.length(row, 9, 9, 'board[i]');
      for (const x of row) c.check(/^[1-9.]$/.test(x), 'cells must be a digit 1-9 or "."');
    }
    return c.result();
  },
});
