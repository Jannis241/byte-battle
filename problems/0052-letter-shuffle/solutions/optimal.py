class Solution:
    def isShuffle(self, a: str, b: str) -> bool:
        if len(a) != len(b):
            return False
        count = [0] * 26
        for x, y in zip(a, b):
            count[ord(x) - 97] += 1
            count[ord(y) - 97] -= 1
        return all(c == 0 for c in count)
