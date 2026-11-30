class Solution:
    def splitLabels(self, s: str) -> List[int]:
        last = {ch: i for i, ch in enumerate(s)}
        parts, start, end = [], 0, 0
        for i, ch in enumerate(s):
            end = max(end, last[ch])  # the part must reach this letter's last copy
            if i == end:              # nothing in s[start..i] occurs later
                parts.append(i - start + 1)
                start = i + 1
        return parts
