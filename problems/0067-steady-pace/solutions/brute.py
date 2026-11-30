class Solution:
    def minPace(self, piles: List[int], hours: int) -> int:
        k = 1
        while sum((p + k - 1) // k for p in piles) > hours:
            k += 1
        return k
