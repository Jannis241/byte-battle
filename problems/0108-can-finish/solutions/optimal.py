from collections import deque


class Solution:
    def canFinish(self, n: int, prerequisites: List[List[int]]) -> bool:
        needs = [0] * n  # number of unfinished prerequisites (in-degree)
        unlocks = [[] for _ in range(n)]
        for course, before in prerequisites:
            needs[course] += 1
            unlocks[before].append(course)
        ready = deque(c for c in range(n) if needs[c] == 0)
        done = 0
        while ready:
            c = ready.popleft()
            done += 1
            for nxt in unlocks[c]:
                needs[nxt] -= 1
                if needs[nxt] == 0:
                    ready.append(nxt)
        return done == n  # courses on a cycle never become ready
