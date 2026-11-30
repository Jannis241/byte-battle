class Solution:
    def loopStart(self, fuel: List[int], cost: List[int]) -> int:
        total = tank = start = 0
        for i in range(len(fuel)):
            gain = fuel[i] - cost[i]
            total += gain
            tank += gain
            if tank < 0:  # starting at `start` fails here – so does every station up to i
                start = i + 1
                tank = 0
        return start if total >= 0 else -1
