class Solution:
    def canMakeTarget(self, triplets: List[List[int]], target: List[int]) -> bool:
        best = [0, 0, 0]
        for t in triplets:
            if all(t[j] <= target[j] for j in range(3)):  # never overshoots: merge it in
                best = [max(best[j], t[j]) for j in range(3)]
        return best == target
