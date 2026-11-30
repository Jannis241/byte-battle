class Solution:
    def canAttendAll(self, meetings: List[List[int]]) -> bool:
        meetings = sorted(meetings)
        for i in range(1, len(meetings)):
            if meetings[i][0] < meetings[i - 1][1]:  # starts before the previous one ends
                return False
        return True
