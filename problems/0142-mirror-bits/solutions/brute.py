class Solution:
    def mirrorBits(self, n: int) -> int:
        return int(format(n, '032b')[::-1], 2)
