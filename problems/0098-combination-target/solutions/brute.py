class Solution:
    def combinationSum(self, candidates: List[int], target: int) -> List[List[int]]:
        ways = [[] for _ in range(target + 1)]
        ways[0] = [[]]
        for c in candidates:
            for t in range(c, target + 1):
                ways[t] = ways[t] + [combo + [c] for combo in ways[t - c]]
        return ways[target]
