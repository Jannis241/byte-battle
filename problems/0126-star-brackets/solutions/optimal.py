class Solution:
    def canBalance(self, s: str) -> bool:
        lo = hi = 0  # the possible numbers of open brackets form the range lo..hi
        for ch in s:
            if ch == '(':
                lo, hi = lo + 1, hi + 1
            elif ch == ')':
                lo, hi = lo - 1, hi - 1
            else:
                lo, hi = lo - 1, hi + 1
            if hi < 0:  # too many ')' even if every joker opened
                return False
            lo = max(lo, 0)
        return lo == 0
