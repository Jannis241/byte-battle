class Solution:
    def minPace(self, piles: List[int], hours: int) -> int:
        def fast_enough(k: int) -> bool:
            return sum((p + k - 1) // k for p in piles) <= hours

        lo, hi = 1, max(piles)
        while lo < hi:
            mid = (lo + hi) // 2
            if fast_enough(mid):
                hi = mid
            else:
                lo = mid + 1
        return lo
