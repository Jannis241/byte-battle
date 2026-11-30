class Solution:
    def maxAreaOfIsland(self, grid: List[List[int]]) -> int:
        # union-find over the land cells
        rows, cols = len(grid), len(grid[0])
        parent = list(range(rows * cols))
        size = [1] * (rows * cols)

        def find(a):
            while parent[a] != a:
                parent[a] = parent[parent[a]]
                a = parent[a]
            return a

        def union(a, b):
            a, b = find(a), find(b)
            if a != b:
                if size[a] < size[b]:
                    a, b = b, a
                parent[b] = a
                size[a] += size[b]

        for r in range(rows):
            for c in range(cols):
                if grid[r][c]:
                    if r + 1 < rows and grid[r + 1][c]:
                        union(r * cols + c, (r + 1) * cols + c)
                    if c + 1 < cols and grid[r][c + 1]:
                        union(r * cols + c, r * cols + c + 1)
        return max((size[find(r * cols + c)] for r in range(rows) for c in range(cols) if grid[r][c]), default=0)
