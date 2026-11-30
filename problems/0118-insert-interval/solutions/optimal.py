class Solution:
    def insertInterval(self, intervals: List[List[int]], newInterval: List[int]) -> List[List[int]]:
        start, end = newInterval
        out, i, n = [], 0, len(intervals)
        while i < n and intervals[i][1] < start:  # ends before the new interval starts
            out.append(intervals[i])
            i += 1
        while i < n and intervals[i][0] <= end:  # overlaps: grow the new interval
            start = min(start, intervals[i][0])
            end = max(end, intervals[i][1])
            i += 1
        out.append([start, end])
        out.extend(intervals[i:])  # starts after the new interval ends
        return out
