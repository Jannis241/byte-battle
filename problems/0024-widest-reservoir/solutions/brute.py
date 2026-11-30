class Solution:
    def maxReservoir(self, walls: List[int]) -> int:
        best = 0
        n = len(walls)
        for i in range(n):
            for j in range(i + 1, n):
                best = max(best, min(walls[i], walls[j]) * (j - i))
        return best
