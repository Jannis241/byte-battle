class Solution:
    def countRanges(self, nums: List[int], k: int) -> int:
        count = {0: 1}
        prefix = 0
        ranges = 0
        for x in nums:
            prefix += x
            ranges += count.get(prefix - k, 0)
            count[prefix] = count.get(prefix, 0) + 1
        return ranges
