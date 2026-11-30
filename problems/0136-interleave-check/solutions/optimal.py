class Solution:
    def isInterleaving(self, a: str, b: str, mixed: str) -> bool:
        n, m = len(a), len(b)
        if n + m != len(mixed):
            return False
        # ok[j]: a[:i] and b[:j] can form mixed[:i + j] (row i, updated in place)
        ok = [True] + [False] * m
        for j in range(1, m + 1):
            ok[j] = ok[j - 1] and b[j - 1] == mixed[j - 1]
        for i in range(1, n + 1):
            ok[0] = ok[0] and a[i - 1] == mixed[i - 1]
            for j in range(1, m + 1):
                c = mixed[i + j - 1]
                ok[j] = (ok[j] and a[i - 1] == c) or (ok[j - 1] and b[j - 1] == c)
        return ok[m]
