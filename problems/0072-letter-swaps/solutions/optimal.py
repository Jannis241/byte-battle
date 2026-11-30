class Solution:
    def longestSameRun(self, s: str, k: int) -> int:
        count = [0] * 26
        left = 0
        max_count = 0
        for right, ch in enumerate(s):
            i = ord(ch) - 65
            count[i] += 1
            max_count = max(max_count, count[i])
            if right - left + 1 - max_count > k:
                count[ord(s[left]) - 65] -= 1
                left += 1
        return len(s) - left
