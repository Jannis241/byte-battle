class Solution:
    def alienOrder(self, words: List[str]) -> str:
        edges = {c: set() for w in words for c in w}
        for first, second in zip(words, words[1:]):
            for a, b in zip(first, second):
                if a != b:
                    edges[a].add(b)  # the first difference decides: a comes before b
                    break
            else:
                if len(first) > len(second):
                    return ""  # a word cannot come before its own prefix
        indegree = {c: 0 for c in edges}
        for c in edges:
            for d in edges[c]:
                indegree[d] += 1
        queue = deque(c for c in edges if indegree[c] == 0)
        order = []
        while queue:  # Kahn's algorithm
            c = queue.popleft()
            order.append(c)
            for d in edges[c]:
                indegree[d] -= 1
                if indegree[d] == 0:
                    queue.append(d)
        return "".join(order) if len(order) == len(edges) else ""  # leftovers lie on a cycle
