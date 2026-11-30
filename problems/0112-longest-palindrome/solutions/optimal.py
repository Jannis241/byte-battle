class Solution:
    def longestPalindrome(self, s: str) -> str:
        n = len(s)
        best_start, best_len = 0, 1
        for centre in range(2 * n - 1):
            left, right = centre // 2, (centre + 1) // 2  # a character or the gap after it
            while left >= 0 and right < n and s[left] == s[right]:
                left -= 1
                right += 1
            length = right - left - 1
            if length > best_len:  # strictly longer: ties keep the leftmost
                best_start, best_len = left + 1, length
        return s[best_start:best_start + best_len]
