class Solution:
    def longestClimb(self, grid: List[List[int]]) -> int:
        m, n = len(grid), len(grid[0])

        def climb(r, c):
            longest = 1
            for nr, nc in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
                if 0 <= nr < m and 0 <= nc < n and grid[nr][nc] > grid[r][c]:
                    longest = max(longest, 1 + climb(nr, nc))
            return longest

        return max(climb(r, c) for r in range(m) for c in range(n))
