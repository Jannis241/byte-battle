class Solution:
    def redundantLink(self, edges: List[List[int]]) -> List[int]:
        n = len(edges)
        parent = list(range(n + 1))
        size = [1] * (n + 1)

        def find(x):
            while parent[x] != x:
                parent[x] = parent[parent[x]]  # path compression (halving)
                x = parent[x]
            return x

        for a, b in edges:
            ra, rb = find(a), find(b)
            if ra == rb:
                return [a, b]  # already connected: this link closes the cycle
            if size[ra] < size[rb]:
                ra, rb = rb, ra
            parent[rb] = ra  # union by size
            size[ra] += size[rb]
        return []
