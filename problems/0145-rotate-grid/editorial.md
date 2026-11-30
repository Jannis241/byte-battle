## Intuition

Clockwise rotation sends the cell `(r, c)` to `(c, n − 1 − r)`: the first row becomes the last column. With a second grid that is a single loop – but in place, writing one cell would destroy a value that is still needed.

Two observations avoid juggling cells:

1. **Transposing** (mirroring at the main diagonal) sends `(r, c)` to `(c, r)` and is easy in place: swap each pair above the diagonal with its partner below.
2. **Reversing each row** sends `(c, r)` to `(c, n − 1 − r)`.

Together they give exactly `(r, c) → (c, n − 1 − r)`. Breaking a geometric transformation into simple reflections is a trick worth remembering: counter-clockwise is "transpose, then reverse each column", 180° is "reverse the rows, then reverse each row".

## Approach 1: Copy

Fill a new grid with `new[c][n − 1 − r] = grid[r][c]` and copy it back.

**Complexity**

- Time: `O(n²)`
- Space: `O(n²)`

## Approach 2: Transpose, then reverse rows

```
for r in range(n):
    for c in range(r + 1, n):
        grid[r][c], grid[c][r] = grid[c][r], grid[r][c]
for row in grid:
    row.reverse()
```

**Complexity**

- Time: `O(n²)`
- Space: `O(1)`

A third way rotates four cells at a time in rings from the outside in – also `O(1)` space, but much easier to get wrong.

## Common mistakes

- Swapping every pair twice while transposing (looping `c` over the whole row) – the grid ends up unchanged.
- Reversing columns instead of rows, which rotates counter-clockwise.
