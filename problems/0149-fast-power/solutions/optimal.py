class Solution:
    def powerMod(self, base: int, exponent: int) -> int:
        MOD = 1_000_000_007
        result, square = 1, base % MOD
        while exponent > 0:
            if exponent & 1:  # this bit of the exponent is set
                result = result * square % MOD
            square = square * square % MOD  # x^(2^k) -> x^(2^(k+1))
            exponent >>= 1
        return result
