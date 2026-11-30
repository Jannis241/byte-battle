class Solution:
    def bestStretch(self, gains: List[int]) -> int:
        best = gains[0]
        for l in range(len(gains)):
            total = 0
            for r in range(l, len(gains)):
                total += gains[r]
                best = max(best, total)
        return best
