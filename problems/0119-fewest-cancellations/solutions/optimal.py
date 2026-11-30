class Solution:
    def fewestCancellations(self, meetings: List[List[int]]) -> int:
        kept, free_at = 0, -1
        for start, end in sorted(meetings, key=lambda m: m[1]):  # earliest end first
            if start >= free_at:
                kept += 1
                free_at = end
        return len(meetings) - kept
