class Solution:
    def longestUniqueRun(self, s: str) -> int:
        best = 0
        for start in range(len(s)):
            seen = set()
            for ch in s[start:]:
                if ch in seen:
                    break
                seen.add(ch)
            best = max(best, len(seen))
        return best
