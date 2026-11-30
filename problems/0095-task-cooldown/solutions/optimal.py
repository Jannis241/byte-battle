import heapq
from collections import Counter, deque


class Solution:
    def leastInterval(self, tasks: List[str], n: int) -> int:
        heap = [-count for count in Counter(tasks).values()]  # max-heap of remaining counts
        heapq.heapify(heap)
        cooling = deque()  # (negated remaining count, time when it may run again)
        time = 0
        while heap or cooling:
            time += 1
            if heap:
                left = heapq.heappop(heap) + 1  # run one task of the largest kind
                if left:
                    cooling.append((left, time + n))
            else:
                time = cooling[0][1]  # idle until the next kind is ready
            if cooling and cooling[0][1] == time:
                heapq.heappush(heap, cooling.popleft()[0])
        return time
