class Solution:
    def containsAnagram(self, pattern: str, text: str) -> bool:
        m, n = len(pattern), len(text)
        if m > n:
            return False
        need = [0] * 26
        have = [0] * 26
        for ch in pattern:
            need[ord(ch) - 97] += 1
        for ch in text[:m]:
            have[ord(ch) - 97] += 1
        matches = sum(1 for i in range(26) if need[i] == have[i])
        for right in range(m, n + 1):
            if matches == 26:
                return True
            if right == n:
                break
            for i, delta in ((ord(text[right]) - 97, 1), (ord(text[right - m]) - 97, -1)):
                if have[i] == need[i]:
                    matches -= 1
                have[i] += delta
                if have[i] == need[i]:
                    matches += 1
        return False
