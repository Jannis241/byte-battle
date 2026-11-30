class Solution:
    def containsAnagram(self, pattern: str, text: str) -> bool:
        target = sorted(pattern)
        m = len(pattern)
        for i in range(len(text) - m + 1):
            if sorted(text[i:i + m]) == target:
                return True
        return False
