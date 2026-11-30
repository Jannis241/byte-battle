class Solution:
    def sortedSquares(self, nums: List[int]) -> List[int]:
        n = len(nums)
        out = [0] * n
        left, right = 0, n - 1
        for k in range(n - 1, -1, -1):
            if abs(nums[left]) > abs(nums[right]):
                out[k] = nums[left] * nums[left]
                left += 1
            else:
                out[k] = nums[right] * nums[right]
                right -= 1
        return out
