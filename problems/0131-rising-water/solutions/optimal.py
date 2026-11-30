class Solution:
    def swimTime(self, grid: List[List[int]]) -> int:
        n = len(grid)
        heap = [(grid[0][0], 0, 0)]  # (earliest time to stand on the cell, row, col)
        seen = [[False] * n for _ in range(n)]
        seen[0][0] = True
        while heap:
            t, r, c = heappop(heap)
            if r == n - 1 and c == n - 1:
                return t
            for nr, nc in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
                if 0 <= nr < n and 0 <= nc < n and not seen[nr][nc]:
                    seen[nr][nc] = True
                    heappush(heap, (max(t, grid[nr][nc]), nr, nc))  # max, not +
        return -1
