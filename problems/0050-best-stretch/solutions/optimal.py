class Solution:
    def bestStretch(self, gains: List[int]) -> int:
        cur = best = gains[0]
        for x in gains[1:]:
            cur = x if cur < 0 else cur + x
            if cur > best:
                best = cur
        return best
