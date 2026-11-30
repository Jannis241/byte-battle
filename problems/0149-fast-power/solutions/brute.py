class Solution:
    def powerMod(self, base: int, exponent: int) -> int:
        MOD = 1_000_000_007
        result = 1
        for _ in range(exponent):
            result = result * base % MOD
        return result
