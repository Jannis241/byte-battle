class Solution:
    def spreadTime(self, n: int, links: List[List[int]], source: int) -> int:
        INF = float('inf')
        dist = [INF] * n
        dist[source] = 0
        for _ in range(n - 1):
            changed = False
            for a, b, t in links:
                if dist[a] + t < dist[b]:
                    dist[b] = dist[a] + t
                    changed = True
            if not changed:
                break
        worst = max(dist)
        return -1 if worst == INF else worst
