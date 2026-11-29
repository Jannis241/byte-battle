class Solution:
    def courseOrder(self, n: int, prerequisites: List[List[int]]) -> List[int]:
        dependents = [[] for _ in range(n)]
        indegree = [0] * n
        for course, before in prerequisites:
            dependents[before].append(course)
            indegree[course] += 1
        queue = deque(c for c in range(n) if indegree[c] == 0)
        order = []
        while queue:
            c = queue.popleft()
            order.append(c)
            for d in dependents[c]:
                indegree[d] -= 1
                if indegree[d] == 0:
                    queue.append(d)
        return order if len(order) == n else []
