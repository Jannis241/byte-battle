Whenever a cell of the `m × n` grid contains `0`, set its **entire row and column** to `0`. Only zeros that were in the grid **originally** count – zeros you write do not spread further.

Do it **in place**; the function returns nothing and the judge checks `grid` afterwards. Aim for `O(1)` extra space.

**Constraints:**

- `1 <= m, n <= 300`
- `-2³¹ <= grid[r][c] <= 2³¹ − 1`
