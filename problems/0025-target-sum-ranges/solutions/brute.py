class Solution:
    def countRanges(self, nums: List[int], k: int) -> int:
        ranges = 0
        for l in range(len(nums)):
            total = 0
            for r in range(l, len(nums)):
                total += nums[r]
                if total == k:
                    ranges += 1
        return ranges
