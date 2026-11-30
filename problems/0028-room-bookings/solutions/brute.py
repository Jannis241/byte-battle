class Solution:
    def minRooms(self, meetings: List[List[int]]) -> int:
        best = 0
        for s, _ in meetings:
            running = sum(1 for a, b in meetings if a <= s < b)
            best = max(best, running)
        return best
