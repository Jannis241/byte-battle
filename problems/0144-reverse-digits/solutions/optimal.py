class Solution:
    def reverseDigits(self, x: int) -> int:
        LIMIT = 2**31 - 1  # positive bound; the negative one is LIMIT + 1
        sign = -1 if x < 0 else 1
        x = abs(x)
        bound = LIMIT if sign > 0 else LIMIT + 1
        result = 0
        while x:
            digit = x % 10
            x //= 10
            # check before multiplying, as if only 32 bits were available
            if result > bound // 10 or (result == bound // 10 and digit > bound % 10):
                return 0
            result = result * 10 + digit
        return sign * result
