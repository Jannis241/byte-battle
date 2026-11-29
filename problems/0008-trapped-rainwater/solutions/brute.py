class Solution:
    def trappedWater(self, heights: List[int]) -> int:
        n = len(heights)
        water = 0
        for i in range(n):
            left = 0
            for j in range(i + 1):
                left = max(left, heights[j])
            right = 0
            for j in range(i, n):
                right = max(right, heights[j])
            water += min(left, right) - heights[i]
        return water
