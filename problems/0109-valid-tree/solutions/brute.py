class Solution:
    def validTree(self, n: int, edges: List[List[int]]) -> bool:
        adj = [[] for _ in range(n)]
        for a, b in edges:
            adj[a].append(b)
            adj[b].append(a)
        parent = {0: -1}
        stack = [0]
        while stack:
            x = stack.pop()
            for y in adj[x]:
                if y == parent[x]:
                    continue
                if y in parent:
                    return False  # reached a visited node that is not the parent: cycle
                parent[y] = x
                stack.append(y)
        return len(parent) == n
