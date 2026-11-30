## Intuition

Every path into a cell arrives from above or from the left. So the number of paths to a cell is the sum of the paths to those two neighbours – and 0 for a blocked cell. Filling the grid row by row from the top-left counts all paths without following any of them.

## Approach 1: Follow every path

Recursively move right and down from the start and count the times the goal is reached. The number of paths – and with it the running time – grows exponentially: an empty 20 × 20 grid already has 35 345 263 800 paths.

**Complexity**

- Time: exponential.
- Space: `O(m + n)` for the recursion.

## Approach 2: Count per cell

The last move into cell `(r, c)` came either from above or from the left. So the number of paths that end in a free cell is

`paths[r][c] = paths[r − 1][c] + paths[r][c − 1]`,

with `paths[0][0] = 1` if the start is free, and `0` for blocked cells and for cells outside the grid.

Filling the table row by row needs only one row: when you process row `r` from left to right, `row[c]` still holds the value from row `r − 1` (the cell above) and `row[c − 1]` already holds the new value of the left neighbour:

```
row[c] = 0                     if the cell is blocked
row[c] = row[c] + row[c - 1]   otherwise (mod 1 000 000 007)
```

Taking the remainder after every addition keeps the values below 2 · 10⁹ + 14, which still fits into a 64-bit integer (and into 32 bits as long as you compute the sum in 64 bits before the remainder).

**Complexity**

- Time: `O(m · n)`
- Space: `O(n)`

## Common mistakes

- Not setting blocked cells to 0, so paths flow through them.
- Forgetting that the start or the goal itself may be blocked.
- Initialising the whole first row and column with 1 – a blocked cell cuts off everything behind it.
