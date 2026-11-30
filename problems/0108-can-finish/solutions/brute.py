class Solution:
    def canFinish(self, n: int, prerequisites: List[List[int]]) -> bool:
        unlocks = [[] for _ in range(n)]
        for course, before in prerequisites:
            unlocks[before].append(course)
        for start in range(n):
            seen = set()
            stack = list(unlocks[start])
            while stack:
                x = stack.pop()
                if x == start:
                    return False  # start waits for itself
                if x not in seen:
                    seen.add(x)
                    stack.extend(unlocks[x])
        return True
