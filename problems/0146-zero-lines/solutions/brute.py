class Solution:
    def zeroLines(self, grid: List[List[int]]) -> None:
        m, n = len(grid), len(grid[0])
        rows = {r for r in range(m) for c in range(n) if grid[r][c] == 0}
        cols = {c for r in range(m) for c in range(n) if grid[r][c] == 0}
        for r in range(m):
            for c in range(n):
                if r in rows or c in cols:
                    grid[r][c] = 0
