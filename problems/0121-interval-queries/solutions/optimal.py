import heapq


class Solution:
    def smallestCovering(self, intervals: List[List[int]], queries: List[int]) -> List[int]:
        intervals = sorted(intervals)
        answer = [-1] * len(queries)
        heap = []  # (size, right) of intervals that started at or before the current query
        i = 0
        for j in sorted(range(len(queries)), key=queries.__getitem__):
            x = queries[j]
            while i < len(intervals) and intervals[i][0] <= x:
                left, right = intervals[i]
                heapq.heappush(heap, (right - left + 1, right))
                i += 1
            while heap and heap[0][1] < x:  # ended before x (and before every later query)
                heapq.heappop(heap)
            if heap:
                answer[j] = heap[0][0]
        return answer
