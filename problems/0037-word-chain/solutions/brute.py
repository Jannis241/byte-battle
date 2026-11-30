class Solution:
    def shortestChain(self, start: str, goal: str, words: List[str]) -> int:
        nodes = [start] + [w for w in words if w != start]

        def close(a: str, b: str) -> bool:
            return sum(1 for x, y in zip(a, b) if x != y) == 1

        # build the whole graph by comparing every pair of words
        adj = [[] for _ in nodes]
        for i in range(len(nodes)):
            for j in range(i + 1, len(nodes)):
                if close(nodes[i], nodes[j]):
                    adj[i].append(j)
                    adj[j].append(i)

        dist = [0] * len(nodes)
        dist[0] = 1
        queue = [0]
        for i in queue:
            for j in adj[i]:
                if not dist[j]:
                    dist[j] = dist[i] + 1
                    if nodes[j] == goal:
                        return dist[j]
                    queue.append(j)
        return 0
