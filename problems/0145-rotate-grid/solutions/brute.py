class Solution:
    def rotateGrid(self, grid: List[List[int]]) -> None:
        n = len(grid)
        rotated = [[0] * n for _ in range(n)]
        for r in range(n):
            for c in range(n):
                rotated[c][n - 1 - r] = grid[r][c]
        for r in range(n):
            grid[r][:] = rotated[r]
