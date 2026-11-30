A robot stands in the top-left cell of an `m × n` grid and wants to reach the bottom-right cell. It can only move **one cell right** or **one cell down** at a time. Cells with `grid[r][c] == 1` are blocked; cells with `0` are free.

Return the number of different paths from the top-left to the bottom-right cell that use only free cells. If the start or the goal is blocked, there is no path.

The number can be very large, so return it **modulo `1 000 000 007`**.

**Constraints:**

- `1 <= m, n <= 100`
- `grid[r][c]` is `0` or `1`
