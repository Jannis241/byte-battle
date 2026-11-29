class Solution:
    def spreadTime(self, n: int, links: List[List[int]], source: int) -> int:
        graph = [[] for _ in range(n)]
        for a, b, t in links:
            graph[a].append((b, t))
        dist = [-1] * n
        heap = [(0, source)]
        reached = 0
        while heap:
            d, u = heappop(heap)
            if dist[u] != -1:
                continue
            dist[u] = d
            reached += 1
            for v, t in graph[u]:
                if dist[v] == -1:
                    heappush(heap, (d + t, v))
        return max(dist) if reached == n else -1
