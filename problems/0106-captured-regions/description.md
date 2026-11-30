`board` contains `'X'` and `'O'`. A **region** is a group of `'O'` cells connected horizontally or vertically. A region is **captured** if none of its cells lies on the edge of the board – it is completely surrounded by `'X'`.

Change the board **in place**: replace every `'O'` of every captured region by `'X'`. Nothing is returned; the judge checks the modified board.

**Constraints:**

- `1 <= rows, columns <= 200`
- `board[r][c]` is `'X'` or `'O'`
