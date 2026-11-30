class Solution:
    def canMakeTarget(self, triplets: List[List[int]], target: List[int]) -> bool:
        n = len(triplets)
        for mask in range(1, 1 << n):
            merged = [0, 0, 0]
            for i in range(n):
                if mask >> i & 1:
                    merged = [max(merged[j], triplets[i][j]) for j in range(3)]
            if merged == target:
                return True
        return False
