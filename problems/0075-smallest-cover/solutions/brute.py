class Solution:
    def smallestCover(self, s: str, t: str) -> str:
        need = {}
        for ch in t:
            need[ch] = need.get(ch, 0) + 1
        best = ""
        for i in range(len(s)):
            have = {}
            for j in range(i, len(s)):
                have[s[j]] = have.get(s[j], 0) + 1
                if all(have.get(c, 0) >= k for c, k in need.items()):
                    if not best or j - i + 1 < len(best):
                        best = s[i:j + 1]
                    break
        return best
