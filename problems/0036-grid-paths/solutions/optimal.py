class Solution:
    def countPaths(self, grid: List[List[int]]) -> int:
        MOD = 1_000_000_007
        n = len(grid[0])
        row = [0] * n
        row[0] = 1
        for cells in grid:
            for c in range(n):
                if cells[c]:
                    row[c] = 0
                elif c > 0:
                    row[c] = (row[c] + row[c - 1]) % MOD
        return row[n - 1]
