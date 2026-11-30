class Solution:
    def editCost(self, source: str, target: str) -> int:
        n = len(target)
        prev = list(range(n + 1))
        for i in range(1, len(source) + 1):
            cur = [i] + [0] * n
            a = source[i - 1]
            for j in range(1, n + 1):
                if a == target[j - 1]:
                    cur[j] = prev[j - 1]
                else:
                    cur[j] = 1 + min(prev[j - 1], prev[j], cur[j - 1])
            prev = cur
        return prev[n]
