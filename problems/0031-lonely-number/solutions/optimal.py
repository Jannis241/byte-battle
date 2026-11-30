class Solution:
    def lonelyNumber(self, nums: List[int]) -> int:
        result = 0
        for x in nums:
            result ^= x
        return result
