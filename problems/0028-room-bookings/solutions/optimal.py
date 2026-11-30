class Solution:
    def minRooms(self, meetings: List[List[int]]) -> int:
        starts = sorted(m[0] for m in meetings)
        ends = sorted(m[1] for m in meetings)
        running = best = 0
        j = 0
        for s in starts:
            while ends[j] <= s:
                running -= 1
                j += 1
            running += 1
            best = max(best, running)
        return best
