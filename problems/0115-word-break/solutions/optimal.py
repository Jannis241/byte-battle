class Solution:
    def wordBreak(self, s: str, words: List[str]) -> bool:
        word_set = set(words)
        longest = max(map(len, words))
        n = len(s)
        ok = [True] + [False] * n  # ok[i]: s[:i] can be split into words
        for i in range(1, n + 1):
            for j in range(max(0, i - longest), i):
                if ok[j] and s[j:i] in word_set:
                    ok[i] = True
                    break
        return ok[n]
