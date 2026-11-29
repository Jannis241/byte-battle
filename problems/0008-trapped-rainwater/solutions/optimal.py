class Solution:
    def trappedWater(self, heights: List[int]) -> int:
        lo, hi = 0, len(heights) - 1
        left_max = right_max = 0
        water = 0
        while lo < hi:
            if heights[lo] <= heights[hi]:
                if heights[lo] > left_max:
                    left_max = heights[lo]
                water += left_max - heights[lo]
                lo += 1
            else:
                if heights[hi] > right_max:
                    right_max = heights[hi]
                water += right_max - heights[hi]
                hi -= 1
        return water
