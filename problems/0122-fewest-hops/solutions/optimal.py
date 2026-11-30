class Solution:
    def fewestHops(self, hops: List[int]) -> int:
        used = end = farthest = 0
        for i in range(len(hops) - 1):
            farthest = max(farthest, i + hops[i])
            if i == end:  # every index of this level is done: one more hop
                used += 1
                end = farthest
        return used
