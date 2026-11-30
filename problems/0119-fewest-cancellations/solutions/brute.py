class Solution:
    def fewestCancellations(self, meetings: List[List[int]]) -> int:
        ms = sorted(meetings)
        n = len(ms)
        keep = [1] * n  # most meetings kept from i on, with meeting i kept
        for i in range(n - 1, -1, -1):
            for j in range(i + 1, n):
                if ms[j][0] >= ms[i][1]:
                    keep[i] = max(keep[i], 1 + keep[j])
        return n - max(keep)
