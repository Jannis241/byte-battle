class Solution:
    def countIslands(self, grid: List[List[str]]) -> int:
        rows, cols = len(grid), len(grid[0])
        parent = list(range(rows * cols))

        def find(a):
            while parent[a] != a:
                parent[a] = parent[parent[a]]
                a = parent[a]
            return a

        count = sum(row.count('1') for row in grid)
        for r in range(rows):
            for c in range(cols):
                if grid[r][c] != '1':
                    continue
                for nr, nc in ((r + 1, c), (r, c + 1)):
                    if nr < rows and nc < cols and grid[nr][nc] == '1':
                        a, b = find(r * cols + c), find(nr * cols + nc)
                        if a != b:
                            parent[a] = b
                            count -= 1
        return count
