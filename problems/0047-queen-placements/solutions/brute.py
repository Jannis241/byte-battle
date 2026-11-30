from itertools import permutations


class Solution:
    def countPlacements(self, n: int) -> int:
        count = 0
        for perm in permutations(range(n)):
            if len({r - c for r, c in enumerate(perm)}) == n and len({r + c for r, c in enumerate(perm)}) == n:
                count += 1
        return count
