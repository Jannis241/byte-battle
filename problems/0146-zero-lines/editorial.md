## Intuition

Clearing rows and columns as soon as a zero is found would create new zeros that then clear more than they should. So the work has two phases: **record** which rows and columns contain a zero, then **clear** them.

Recording needs one flag per row and per column – `O(m + n)` space. To get down to `O(1)`, notice that once a row will be cleared anyway, its contents no longer matter. So the grid can store its own flags: the **first row** marks columns to clear, the **first column** marks rows to clear. Only one problem remains: the first row and column also hold real data. Two extra booleans remember whether they originally contained a zero, and they are cleared last.

## Approach 1: Flag arrays

```
zero_rows = {r for r, c with grid[r][c] == 0}
zero_cols = {c for r, c with grid[r][c] == 0}
clear every cell whose row is in zero_rows or column in zero_cols
```

**Complexity**

- Time: `O(m · n)`
- Space: `O(m + n)`

## Approach 2: Flags inside the grid

```
first_row_zero = 0 in grid[0]
first_col_zero = any(grid[r][0] == 0 for r)
for r in 1..m-1, c in 1..n-1:
    if grid[r][c] == 0:
        grid[r][0] = 0          # mark the row
        grid[0][c] = 0          # mark the column
for r in 1..m-1, c in 1..n-1:
    if grid[r][0] == 0 or grid[0][c] == 0:
        grid[r][c] = 0
clear row 0 if first_row_zero; clear column 0 if first_col_zero
```

**Complexity**

- Time: `O(m · n)`
- Space: `O(1)`

## Common mistakes

- Clearing during the first scan – zeros spread across the whole grid.
- Clearing the first row or column before using the markers stored in them.
