class Solution:
    def mirrorBits(self, n: int) -> int:
        result = 0
        for _ in range(32):  # exactly 32 steps: leading zeros matter
            result = (result << 1) | (n & 1)  # append n's lowest bit
            n >>= 1
        return result
