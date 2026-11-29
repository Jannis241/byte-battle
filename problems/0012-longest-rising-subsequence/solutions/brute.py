class Solution:
    def longestRising(self, nums: List[int]) -> int:
        n = len(nums)
        length = [1] * n
        for i in range(n):
            for j in range(i):
                if nums[j] < nums[i] and length[j] + 1 > length[i]:
                    length[i] = length[j] + 1
        return max(length)
