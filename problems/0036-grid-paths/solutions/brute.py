class Solution:
    def countPaths(self, grid: List[List[int]]) -> int:
        m, n = len(grid), len(grid[0])

        def go(r: int, c: int) -> int:
            if r >= m or c >= n or grid[r][c]:
                return 0
            if r == m - 1 and c == n - 1:
                return 1
            return go(r + 1, c) + go(r, c + 1)

        return go(0, 0) % 1_000_000_007
