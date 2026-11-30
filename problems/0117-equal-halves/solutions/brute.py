class Solution:
    def canPartition(self, nums: List[int]) -> bool:
        total = sum(nums)

        def split(i, left):
            # put nums[i:] into the two groups; left = sum of the first group so far
            if i == len(nums):
                return 2 * left == total
            return split(i + 1, left + nums[i]) or split(i + 1, left)

        return split(0, 0)
