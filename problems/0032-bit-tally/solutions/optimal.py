class Solution:
    def bitTally(self, n: int) -> List[int]:
        tally = [0] * (n + 1)
        for x in range(1, n + 1):
            tally[x] = tally[x >> 1] + (x & 1)
        return tally
