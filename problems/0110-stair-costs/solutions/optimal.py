class Solution:
    def minCostClimb(self, cost: List[int]) -> int:
        a = b = 0  # cheapest way to arrive at step i - 2 and step i - 1
        for i in range(2, len(cost) + 1):
            a, b = b, min(b + cost[i - 1], a + cost[i - 2])
        return b
