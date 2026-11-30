class Solution:
    def isInterleaving(self, a: str, b: str, mixed: str) -> bool:
        if len(a) + len(b) != len(mixed):
            return False

        def go(i, j):
            if i + j == len(mixed):
                return True
            c = mixed[i + j]
            if i < len(a) and a[i] == c and go(i + 1, j):
                return True
            return j < len(b) and b[j] == c and go(i, j + 1)

        return go(0, 0)
