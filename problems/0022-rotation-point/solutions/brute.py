class Solution:
    def findMinimum(self, nums: List[int]) -> int:
        best = nums[0]
        for x in nums:
            if x < best:
                best = x
        return best
