class Solution:
    def minWiring(self, points: List[List[int]]) -> int:
        n = len(points)
        edges = sorted(
            (abs(points[i][0] - points[j][0]) + abs(points[i][1] - points[j][1]), i, j)
            for i in range(n) for j in range(i + 1, n)
        )
        parent = list(range(n))

        def find(x):
            while parent[x] != x:
                parent[x] = parent[parent[x]]
                x = parent[x]
            return x

        total = 0
        for d, i, j in edges:  # Kruskal: cheapest edges first
            a, b = find(i), find(j)
            if a != b:
                parent[a] = b
                total += d
        return total
