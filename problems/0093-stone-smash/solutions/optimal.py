import heapq


class Solution:
    def lastStone(self, stones: List[int]) -> int:
        heap = [-s for s in stones]  # heapq is a min-heap: negate for a max-heap
        heapq.heapify(heap)
        while len(heap) > 1:
            y = -heapq.heappop(heap)
            x = -heapq.heappop(heap)
            if y > x:
                heapq.heappush(heap, x - y)  # = -(y - x)
        return -heap[0] if heap else 0
