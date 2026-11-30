A Sudoku board is a 9 × 9 grid divided into nine 3 × 3 **boxes**. Some cells contain a digit `'1'` to `'9'`, the others are empty (`'.'`).

The board is **valid** if no digit appears twice

- in the same row,
- in the same column, or
- in the same 3 × 3 box.

Only the filled cells matter: the board does not have to be solvable. Return `true` if `board` is valid.

**Constraints:**

- `board.length == 9` and `board[i].length == 9`
- `board[i][j]` is a digit `'1'`–`'9'` or `'.'`
