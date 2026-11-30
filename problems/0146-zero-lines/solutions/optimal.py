class Solution:
    def zeroLines(self, grid: List[List[int]]) -> None:
        m, n = len(grid), len(grid[0])
        first_row_zero = any(v == 0 for v in grid[0])
        first_col_zero = any(grid[r][0] == 0 for r in range(m))
        for r in range(1, m):  # the first row and column store the flags
            for c in range(1, n):
                if grid[r][c] == 0:
                    grid[r][0] = 0
                    grid[0][c] = 0
        for r in range(1, m):
            for c in range(1, n):
                if grid[r][0] == 0 or grid[0][c] == 0:
                    grid[r][c] = 0
        if first_row_zero:  # the flag holders are cleared last
            for c in range(n):
                grid[0][c] = 0
        if first_col_zero:
            for r in range(m):
                grid[r][0] = 0
