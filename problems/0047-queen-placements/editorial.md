## Intuition

Each row holds exactly one queen, so place them row by row. A queen at `(r, c)` blocks its column `c` and its two diagonals, identified by `r − c` and `r + c`. With three sets (or bit masks) for blocked columns and diagonals, checking a square is `O(1)`, and dead ends are cut off as early as possible.

## Approach 1: Try every arrangement of columns

Two queens may not share a row or a column, so a placement is a permutation: row `r` has its queen in column `perm[r]`. Generate all `n!` permutations and check every pair of queens for a shared diagonal.

**Complexity**

- Time: `O(n! · n²)` – for `n = 12`, half a billion permutations.
- Space: `O(n)`

## Approach 2: Backtracking with pruning

Place the queens row by row and only try columns that are still safe. Three sets describe what earlier queens attack:

- `cols` – used columns,
- `diag` – used values of `row − col` (one value per ↘ diagonal),
- `anti` – used values of `row + col` (one value per ↙ diagonal).

A square `(row, col)` is safe if none of the three contains its value. Add the values, recurse into the next row, remove them again. Reaching row `n` means all queens are placed – count it.

Pruning makes a huge difference: for `n = 12` the search visits about 860 000 squares instead of 479 million permutations.

## Bit masks

With `n <= 12` the three sets fit into integers. Shift the diagonal masks by one bit when moving to the next row, and the free columns of a row are

`free = ~(cols | diag | anti) & ((1 << n) − 1)`.

Take the lowest free bit with `free & −free`, remove it with `free & (free − 1)`. This is the fastest version in every language – especially in Python.

**Complexity**

- Time: `O(n!)` in the worst case, far less in practice.
- Space: `O(n)` for the recursion.

## Common mistakes

- Checking only columns and forgetting one of the diagonals.
- Scanning the whole board for conflicts at every step – correct but slow.
- Not undoing the blocked column and diagonals after returning from the recursion.
