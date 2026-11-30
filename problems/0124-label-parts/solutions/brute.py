class Solution:
    def splitLabels(self, s: str) -> List[int]:
        parts, start = [], 0
        for i in range(1, len(s) + 1):
            # cut before position i if no letter appears on both sides
            if i == len(s) or not (set(s[start:i]) & set(s[i:])):
                parts.append(i - start)
                start = i
        return parts
