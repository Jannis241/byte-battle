class Solution:
    def combinationSum2(self, candidates: List[int], target: int) -> List[List[int]]:
        counts = {}
        for c in candidates:
            counts[c] = counts.get(c, 0) + 1
        ways = [[] for _ in range(target + 1)]
        ways[0] = [[]]
        for v, m in counts.items():
            new = [[] for _ in range(target + 1)]
            for t in range(target + 1):
                for j in range(m + 1):
                    if t - j * v < 0:
                        break
                    new[t] += [combo + [v] * j for combo in ways[t - j * v]]
            ways = new
        return ways[target]
