class Solution:
    def missingNumber(self, nums: List[int]) -> int:
        result = len(nums)  # n has no index of its own
        for i, x in enumerate(nums):
            result ^= i ^ x  # every present number cancels with its index
        return result
