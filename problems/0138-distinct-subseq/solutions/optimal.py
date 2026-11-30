class Solution:
    def hiddenCopies(self, s: str, t: str) -> int:
        ways = [1] + [0] * len(t)  # ways[j]: ways to find t[:j] in the part of s seen so far
        for ch in s:
            for j in range(len(t), 0, -1):  # right to left: ways[j - 1] is still the old row
                if ch == t[j - 1]:
                    ways[j] += ways[j - 1]
        return ways[len(t)]
