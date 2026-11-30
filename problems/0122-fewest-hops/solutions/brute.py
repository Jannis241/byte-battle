class Solution:
    def fewestHops(self, hops: List[int]) -> int:
        n = len(hops)
        best = [n] * n
        best[0] = 0
        for i in range(n):
            for j in range(i + 1, min(n, i + hops[i] + 1)):
                best[j] = min(best[j], best[i] + 1)
        return best[-1]
