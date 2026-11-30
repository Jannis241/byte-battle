class Solution:
    def bitTally(self, n: int) -> List[int]:
        out = []
        for x in range(n + 1):
            ones = 0
            while x:
                ones += x & 1
                x >>= 1
            out.append(ones)
        return out
