class Solution:
    def addBits(self, a: int, b: int) -> int:
        MASK = 0xFFFFFFFF  # simulate 32-bit wrap-around
        a, b = a & MASK, b & MASK
        while b:
            # sum without carries, and the carries moved to where they belong
            a, b = (a ^ b) & MASK, ((a & b) << 1) & MASK
        return a if a <= 0x7FFFFFFF else ~(a ^ MASK)  # top bit set: a negative number
