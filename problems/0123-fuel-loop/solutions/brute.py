class Solution:
    def loopStart(self, fuel: List[int], cost: List[int]) -> int:
        n = len(fuel)
        for start in range(n):
            tank = 0
            for step in range(n):
                i = (start + step) % n
                tank += fuel[i] - cost[i]
                if tank < 0:
                    break
            else:
                return start
        return -1
