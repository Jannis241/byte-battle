class Solution:
    def longestClimb(self, grid: List[List[int]]) -> int:
        m, n = len(grid), len(grid[0])
        memo = [[0] * n for _ in range(m)]  # 0 = not computed yet

        def best(r, c):  # longest increasing path starting at (r, c)
            if memo[r][c]:
                return memo[r][c]
            longest = 1
            for nr, nc in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
                if 0 <= nr < m and 0 <= nc < n and grid[nr][nc] > grid[r][c]:
                    longest = max(longest, 1 + best(nr, nc))
            memo[r][c] = longest
            return longest

        return max(best(r, c) for r in range(m) for c in range(n))
