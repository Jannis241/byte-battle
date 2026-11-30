class Solution:
    def isShuffle(self, a: str, b: str) -> bool:
        return sorted(a) == sorted(b)
