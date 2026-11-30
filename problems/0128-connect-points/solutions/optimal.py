class Solution:
    def minWiring(self, points: List[List[int]]) -> int:
        n = len(points)
        dist = [inf] * n  # cheapest wire from each point to the tree built so far
        dist[0] = 0
        in_tree = [False] * n
        total = 0
        for _ in range(n):
            u = min((v for v in range(n) if not in_tree[v]), key=dist.__getitem__)
            in_tree[u] = True
            total += dist[u]
            ux, uy = points[u]
            for v in range(n):
                if not in_tree[v]:
                    d = abs(ux - points[v][0]) + abs(uy - points[v][1])
                    if d < dist[v]:
                        dist[v] = d
        return total
