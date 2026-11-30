class Solution:
    def maxPopScore(self, nums: List[int]) -> int:
        v = [1] + nums + [1]
        m = len(v)
        best = [[0] * m for _ in range(m)]  # best[l][r]: pop everything strictly between l and r
        for length in range(2, m):
            for l in range(m - length):
                r = l + length
                edge = v[l] * v[r]
                row_l, top = best[l], 0
                for k in range(l + 1, r):  # k is popped last: l and r are its neighbours then
                    score = row_l[k] + edge * v[k] + best[k][r]
                    if score > top:
                        top = score
                row_l[r] = top
        return best[0][m - 1]
