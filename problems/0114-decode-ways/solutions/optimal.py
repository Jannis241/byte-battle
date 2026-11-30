class Solution:
    def numDecodings(self, s: str) -> int:
        prev2, prev1 = 1, 0 if s[0] == '0' else 1  # ways for the prefixes of length i - 2 and i - 1
        for i in range(2, len(s) + 1):
            cur = 0
            if s[i - 1] != '0':
                cur += prev1  # the last code is one digit
            if s[i - 2] == '1' or (s[i - 2] == '2' and s[i - 1] <= '6'):
                cur += prev2  # the last code is 10..26
            prev2, prev1 = prev1, cur
        return prev1
