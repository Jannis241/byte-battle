class Solution:
    def countPalindromes(self, s: str) -> int:
        n = len(s)
        count = 0
        for centre in range(2 * n - 1):
            left, right = centre // 2, (centre + 1) // 2
            while left >= 0 and right < n and s[left] == s[right]:
                count += 1  # s[left..right] is a palindrome
                left -= 1
                right += 1
        return count
