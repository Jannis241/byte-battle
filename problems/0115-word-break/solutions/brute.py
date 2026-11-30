class Solution:
    def wordBreak(self, s: str, words: List[str]) -> bool:
        def can(i):
            if i == len(s):
                return True
            return any(s.startswith(w, i) and can(i + len(w)) for w in words)

        return can(0)
