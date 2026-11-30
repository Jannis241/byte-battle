class Solution:
    def robCircle(self, nums: List[int]) -> int:
        def line(lo, hi):
            take = skip = 0  # best so far with the previous house taken / not taken
            for i in range(lo, hi):
                take, skip = skip + nums[i], max(take, skip)
            return max(take, skip)

        n = len(nums)
        if n == 1:
            return nums[0]
        return max(line(1, n), line(0, n - 1))  # skip the first house, or skip the last
