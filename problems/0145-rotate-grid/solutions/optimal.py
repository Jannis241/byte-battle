class Solution:
    def rotateGrid(self, grid: List[List[int]]) -> None:
        n = len(grid)
        for r in range(n):  # transpose: mirror at the main diagonal
            for c in range(r + 1, n):
                grid[r][c], grid[c][r] = grid[c][r], grid[r][c]
        for row in grid:  # then mirror left-right
            row.reverse()
