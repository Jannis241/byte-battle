class Solution:
    def multiplyDigits(self, a: str, b: str) -> str:
        n, m = len(a), len(b)
        slots = [0] * (n + m)  # slots[k]: position k counted from the right
        for i in range(n):
            da = ord(a[i]) - 48
            for j in range(m):
                slots[(n - 1 - i) + (m - 1 - j)] += da * (ord(b[j]) - 48)
        carry = 0
        for k in range(n + m):  # one carry pass from the right
            total = slots[k] + carry
            slots[k], carry = total % 10, total // 10
        while len(slots) > 1 and slots[-1] == 0:  # strip leading zeros, keep one digit
            slots.pop()
        return "".join(chr(48 + d) for d in reversed(slots))
